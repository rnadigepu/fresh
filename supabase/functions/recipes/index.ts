// Edge function: recipe ideas from what is in the household's fridge.
// - The server reads the fridge and the household's safety answers itself; it never trusts the app for them.
// - Every recipe goes through filterRecipes (packages/domain) BEFORE it is stored or returned. The app filters
//   again before showing. Unknown allergen data counts as unsafe.
// - Answers are cached per fridge-and-safety fingerprint for a few hours, and capped per household per month.
// - Without the Anthropic key a recorded sample is returned (mock: true), still filtered.
// - Each safe recipe gets a Pexels stock photo of a similar dish when PEXELS_API_KEY is set (title words only).
// - Logs counts and token use to audit_log, never food names, allergies or recipe text.
import Anthropic from 'npm:@anthropic-ai/sdk@1.10.0';
import { createClient } from 'npm:@supabase/supabase-js@2.120.0';
import { appConfig } from '../../../packages/config/src/index.ts';
import { checkLimits } from '../_shared/limits.ts';
import { withPhotos } from '../_shared/pexels.ts';
import {
  bestDisplay,
  COOKING_STYLES,
  daysUntil,
  filterRecipes,
  FLAVOURS,
  householdSafetyComplete,
  knownOnly,
  normaliseRecipeResult,
  parseCuisine,
  parseRecipeSearch,
  searchResults,
  type Allergen,
  type Diet,
  type Dimension,
  type MemberProfile,
  type Unit,
} from '../../../packages/domain/src/index.ts';
import { OUTPUT_SCHEMA, PROMPT_VERSION, SAFE_REWRITE, SYSTEM_PROMPT, userText, type PromptItem } from './prompt-v1.ts';
import sample from './sample-recipes.json' with { type: 'json' };

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function reply(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}
const fail = (status: number, code: string) => reply(status, { error: code });

async function sha256(text: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const COOK_MINUTES: Record<string, number> = { '15': 15, '30': 30 };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return fail(405, 'method_not_allowed');

  const url = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_SECRET_KEY')!;

  // 1. Who is calling, and which household are they in? (Row-level security applies to this client.)
  const auth = req.headers.get('Authorization') ?? '';
  const userDb = createClient(url, anonKey, { global: { headers: { Authorization: auth } } });
  const { data: userData } = await userDb.auth.getUser();
  const user = userData?.user;
  if (!user) return fail(401, 'not_signed_in');
  const { data: member } = await userDb
    .from('household_members')
    .select('household_id')
    .eq('user_id', user.id)
    .maybeSingle();
  if (!member) return fail(403, 'no_household');
  const householdId = member.household_id as string;

  let body: { refresh?: unknown; cuisine?: unknown; search?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    // an empty body is fine
  }
  const refresh = body.refresh === true;
  // Only names from the known cuisine list reach the prompt; anything else means any cuisine.
  // A typed dish is cleaned to one short line of plain words; a search replaces the cuisine.
  const search = parseRecipeSearch(body.search);
  const cuisine = search ? null : parseCuisine(body.cuisine);

  // 2. Safety answers for everyone who eats here. Anyone unanswered blocks suggestions (unknown = unsafe).
  const [peopleRes, itemsRes, balancesRes] = await Promise.all([
    userDb
      .from('household_people')
      .select('id, allergies, avoided_foods, diets, tastes, safety_confirmed_at')
      .eq('household_id', householdId)
      .order('created_at'),
    userDb
      .from('items')
      .select('id, name, dimension, display_unit, expiry_date')
      .eq('household_id', householdId)
      .is('archived_at', null),
    userDb.from('stock_balances').select('item_id, balance').eq('household_id', householdId),
  ]);
  if (peopleRes.error || itemsRes.error || balancesRes.error) return fail(500, 'server_error');
  const people = peopleRes.data ?? [];
  if (!householdSafetyComplete(people.map((p) => ({ safetyConfirmed: p.safety_confirmed_at !== null })))) {
    return fail(409, 'safety_incomplete');
  }
  const members: MemberProfile[] = people.map((p) => ({
    memberId: p.id,
    allergies: p.allergies as Allergen[],
    avoidedFoods: p.avoided_foods,
    diets: p.diets as Diet[],
  }));

  // 3. What is in the fridge now.
  const today = new Date().toISOString().slice(0, 10);
  const balance = new Map((balancesRes.data ?? []).map((b) => [b.item_id, Number(b.balance ?? 0)]));
  const items: PromptItem[] = (itemsRes.data ?? [])
    .filter((i) => (balance.get(i.id) ?? 0) > 0)
    .map((i) => {
      const shown = bestDisplay(balance.get(i.id)!, i.dimension as Dimension, i.display_unit as Unit);
      return {
        id: i.id,
        name: i.name,
        amount: `${shown.value} ${shown.unit}`,
        expiresInDays: daysUntil(i.expiry_date, today),
      };
    })
    .sort((a, b) => (a.expiresInDays ?? 9999) - (b.expiresInDays ?? 9999))
    .slice(0, 60);
  if (items.length === 0) return fail(409, 'empty_fridge');

  // 4. Same fridge, same safety answers, recently asked: reuse the stored answer.
  const tastes = people.map((p) => (p.tastes ?? {}) as Record<string, unknown>);
  const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  const household = {
    people: people.length,
    allergies: [...new Set(members.flatMap((m) => m.allergies))].sort(),
    avoidedFoods: [...new Set(members.flatMap((m) => m.avoidedFoods))].sort(),
    diets: [...new Set(members.flatMap((m) => m.diets))].sort(),
    cuisines: [...new Set(tastes.flatMap((t) => strings(t.cuisines)))].sort().slice(0, 12),
    staples: [...new Set(tastes.flatMap((t) => strings(t.staples)))].sort().slice(0, 20),
    styles: knownOnly(tastes.flatMap((t) => strings(t.styles)), COOKING_STYLES),
    flavours: knownOnly(tastes.flatMap((t) => strings(t.flavours)), FLAVOURS),
    maxMinutes: Math.min(...tastes.map((t) => COOK_MINUTES[String(t.cookTime)] ?? Infinity)),
    confidence: typeof tastes[0]?.confidence === 'string' ? (tastes[0].confidence as string) : null,
  };
  const prompt = userText(items, {
    ...household,
    maxMinutes: Number.isFinite(household.maxMinutes) ? household.maxMinutes : null,
    cuisine,
    search,
  });
  const stockKey = await sha256(JSON.stringify([appConfig.ai.recipeModel, PROMPT_VERSION, prompt, members]));
  const admin = createClient(url, serviceKey);

  if (!refresh) {
    const since = new Date(Date.now() - appConfig.ai.recipeCacheHours * 3600_000).toISOString();
    const { data: cached } = await userDb
      .from('recipe_batches')
      .select('id, recipes, created_at')
      .eq('household_id', householdId)
      .eq('stock_key', stockKey)
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (cached) return reply(200, { mock: false, cached: true, batchId: cached.id, recipes: cached.recipes });
  }

  // 5. Spending safety caps: a short burst window and the calendar month (packages/config).
  const limited = await checkLimits(
    userDb,
    householdId,
    'recipes',
    appConfig.limits.maxRecipeRequestsPerHouseholdPerMonth,
    appConfig.burst.recipeRequests,
  );
  if (limited) return fail(429, limited);

  const audit = (meta: Record<string, unknown>) =>
    admin.from('audit_log').insert({ household_id: householdId, actor: user.id, action: 'recipes', meta });
  const batchId = crypto.randomUUID();

  // 6. No key yet: the recorded sample, still filtered, so the flow can be tested end to end.
  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) {
    const safe = filterRecipes(normaliseRecipeResult(sample, batchId), members);
    const pictured = await withPhotos(safe.safe);
    await audit({ mock: true, kept: safe.safe.length, excluded: safe.excluded.length, photos: pictured.found });
    return reply(200, { mock: true, cached: false, batchId, recipes: pictured.recipes });
  }

  // 7. Ask Claude. Structured output fixes the JSON shape; packages/domain checks every value and filters.
  const client = new Anthropic({ apiKey, maxRetries: 1, timeout: 90_000 });
  try {
    const ask = (content: string) =>
      client.messages.create({
        model: appConfig.ai.recipeModel,
        max_tokens: 12000,
        system: SYSTEM_PROMPT,
        output_config: { effort: appConfig.ai.recipeEffort, format: { type: 'json_schema', schema: OUTPUT_SCHEMA } },
        messages: [{ role: 'user', content }],
      });
    const usage = { input_tokens: 0, output_tokens: 0 };
    const attempt = async (content: string) => {
      const response = await ask(content);
      usage.input_tokens += response.usage.input_tokens;
      usage.output_tokens += response.usage.output_tokens;
      if (response.stop_reason === 'refusal' || response.stop_reason === 'max_tokens') {
        return { stop: response.stop_reason, filtered: null };
      }
      const textBlock = response.content.find((b) => b.type === 'text');
      let raw: unknown = null;
      try {
        raw = textBlock && textBlock.type === 'text' ? JSON.parse(textBlock.text) : null;
      } catch {
        raw = null;
      }
      return { stop: response.stop_reason, filtered: filterRecipes(normaliseRecipeResult(raw, batchId), members) };
    };

    let result = await attempt(prompt);
    // A search is one recipe. If it did not pass the allergy filter, ask once more for a safe rewrite rather than
    // showing nothing. The second answer goes through the same filter; safety never depends on the model.
    let retried = false;
    if (search && result.filtered && result.filtered.safe.length === 0) {
      retried = true;
      result = await attempt(`${prompt}\n\n${SAFE_REWRITE}`);
    }
    const { stop, filtered } = result;
    if (!filtered) {
      await audit({ model: appConfig.ai.recipeModel, stop, ...usage, searched: search !== null, retried });
      return fail(502, 'no_recipes');
    }
    const excluded = filtered.excluded;
    // A search shows only the dish asked for, picked among the ideas that already passed the filter.
    const picked = search ? searchResults(filtered.safe, search) : { recipes: filtered.safe, matched: null };
    // Photos are added after the safety filter, and any photo in the model's answer is thrown away first.
    const { recipes: safe, found: photos } = await withPhotos(picked.recipes);
    await audit({
      model: appConfig.ai.recipeModel,
      prompt: PROMPT_VERSION,
      ...usage,
      stop,
      kept: safe.length,
      excluded: excluded.length,
      photos,
      // Whether this was a search, whether the title named the dish, and whether a safe rewrite was needed.
      // Never the search text itself.
      searched: search !== null,
      matched: picked.matched,
      retried,
    });
    if (safe.length === 0) return fail(502, 'no_recipes');

    await admin.from('recipe_batches').insert({
      id: batchId,
      household_id: householdId,
      stock_key: stockKey,
      model: appConfig.ai.recipeModel,
      prompt_version: PROMPT_VERSION,
      recipes: safe,
    });
    // Keep the table small: a week of answers is plenty.
    await admin
      .from('recipe_batches')
      .delete()
      .eq('household_id', householdId)
      .lt('created_at', new Date(Date.now() - 7 * 86400_000).toISOString());

    return reply(200, { mock: false, cached: false, batchId, recipes: safe });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return fail(429, 'busy');
    if (e instanceof Anthropic.AuthenticationError) {
      console.error('recipes: Anthropic key rejected');
      return fail(503, 'not_configured');
    }
    if (e instanceof Anthropic.APIError) {
      console.error('recipes: Anthropic API error', e.status);
      return fail(502, 'ai_unavailable');
    }
    console.error('recipes: unexpected error', e instanceof Error ? e.name : 'unknown');
    return fail(500, 'server_error');
  }
});
