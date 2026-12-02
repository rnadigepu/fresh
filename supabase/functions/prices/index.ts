// Edge function: typical-price estimates for fridge items that have no price yet (owner decision 2026-12-02).
// - Only items with no price are sent; a receipt price is never overwritten.
// - Country and currency come from packages/config (Australia, AUD for now).
// - Answers are checked by normalisePriceEstimates (packages/domain) before anything is stored.
// - Sent to the model: item names and whether they are weighed, measured or counted. Nothing about people.
// - Without the Anthropic key it does nothing (prices stay empty; savings show amounts only).
import Anthropic from 'npm:@anthropic-ai/sdk@1.10.0';
import { createClient } from 'npm:@supabase/supabase-js@2.120.0';
import { appConfig } from '../../../packages/config/src/index.ts';
import { normalisePriceEstimates, PRICE_UNIT, type Dimension } from '../../../packages/domain/src/index.ts';

const PROMPT_VERSION = 1;
const MAX_ITEMS = 40;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const fail = (status: number, code: string) => reply(status, { error: code });

const SYSTEM_PROMPT = `You estimate typical grocery prices for a household food app.
For each item, give the typical everyday shelf price at a major supermarket in ${appConfig.money.country}, in
${appConfig.money.currency}, for a standard-quality product (not premium, not on special).
Price unit: per kg for items measured by weight, per litre for items measured by volume, per item for counted items.
Use a plain number (for example 4.5). If you cannot tell what the item is, leave it out. No brand names.`;

const OUTPUT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['prices'],
  properties: {
    prices: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['itemId', 'price'],
        properties: { itemId: { type: 'string' }, price: { type: 'number' } },
      },
    },
  },
} as const;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return fail(405, 'method_not_allowed');

  const url = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_SECRET_KEY')!;

  const userDb = createClient(url, anonKey, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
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

  // Items still without any price (RLS: only this household's rows are visible).
  const { data: rows, error } = await userDb
    .from('items')
    .select('id, name, dimension')
    .eq('household_id', householdId)
    .is('archived_at', null)
    .is('unit_price_cents', null)
    .order('created_at', { ascending: false })
    .limit(MAX_ITEMS);
  if (error) return fail(500, 'server_error');
  const items = (rows ?? []).map((r) => ({
    id: r.id as string,
    name: r.name as string,
    dimension: r.dimension as Dimension,
  }));
  if (items.length === 0) return reply(200, { estimated: 0 });

  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) return reply(200, { estimated: 0, mock: true });

  // Spending safety cap per household per calendar month (UTC).
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  const { count } = await userDb
    .from('audit_log')
    .select('id', { count: 'exact', head: true })
    .eq('household_id', householdId)
    .eq('action', 'prices')
    .gte('created_at', monthStart);
  if ((count ?? 0) >= appConfig.limits.maxPriceRequestsPerHouseholdPerMonth) return fail(429, 'monthly_limit');

  const admin = createClient(url, serviceKey);
  const list = items.map((i) => `- id ${i.id}: ${i.name} (price per ${PRICE_UNIT[i.dimension]})`).join('\n');
  const client = new Anthropic({ apiKey, maxRetries: 1, timeout: 60_000 });
  try {
    const response = await client.messages.create({
      model: appConfig.ai.priceModel,
      max_tokens: 4000,
      system: SYSTEM_PROMPT,
      output_config: { effort: appConfig.ai.priceEffort, format: { type: 'json_schema', schema: OUTPUT_SCHEMA } },
      messages: [{ role: 'user', content: `Items:\n${list}` }],
    });
    const text = response.content.find((b) => b.type === 'text');
    let raw: unknown = null;
    try {
      raw = text && text.type === 'text' ? JSON.parse(text.text) : null;
    } catch {
      raw = null;
    }
    const estimates = normalisePriceEstimates(raw, items);
    // Fill gaps only: the "is null" guard keeps a receipt price that arrived meanwhile.
    for (const est of estimates) {
      await admin
        .from('items')
        .update({ unit_price_cents: est.unitPriceCents, price_is_estimate: true })
        .eq('id', est.itemId)
        .eq('household_id', householdId)
        .is('unit_price_cents', null);
    }
    await admin.from('audit_log').insert({
      household_id: householdId,
      actor: user.id,
      action: 'prices',
      meta: {
        model: appConfig.ai.priceModel,
        prompt: PROMPT_VERSION,
        asked: items.length,
        estimated: estimates.length,
        input_tokens: response.usage.input_tokens,
        output_tokens: response.usage.output_tokens,
      },
    });
    return reply(200, { estimated: estimates.length });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return fail(429, 'busy');
    if (e instanceof Anthropic.APIError) {
      console.error('prices: Anthropic API error', e.status);
      return fail(502, 'ai_unavailable');
    }
    console.error('prices: unexpected error', e instanceof Error ? e.name : 'unknown');
    return fail(500, 'server_error');
  }
});
