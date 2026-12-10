// Edge function: read one photo of the outside of a fridge and describe its look for the Home door
// (owner request 2026-12-10, decision 0020): colours, door style, and boxes around the magnets.
// - The photo is NEVER stored: read from the request, sent to the model, dropped. The app cuts the magnets out of
//   its own copy and keeps only those small cut-outs, in the household's private storage.
// - The Anthropic key lives in Supabase secrets only. Without it, a recorded sample answer is returned
//   (marked mock: true). The app checks the answer with normaliseFridgeLook in packages/domain.
// - Logs token counts to audit_log, never photo content.
import Anthropic from 'npm:@anthropic-ai/sdk@1.10.0';
import { createClient } from 'npm:@supabase/supabase-js@2.120.0';
import { appConfig } from '../../../packages/config/src/index.ts';
import { checkLimits } from '../_shared/limits.ts';
import { OUTPUT_SCHEMA, PROMPT_VERSION, SYSTEM_PROMPT, USER_TEXT } from './prompt-v1.ts';
import sample from './sample.json' with { type: 'json' };

type MediaType = 'image/jpeg' | 'image/png' | 'image/webp';
const MEDIA_TYPES: readonly MediaType[] = ['image/jpeg', 'image/png', 'image/webp'];

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function reply(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}
// Errors carry a short code the app turns into friendly text; details stay in the server log.
const fail = (status: number, code: string) => reply(status, { error: code });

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

  // 2. Check the request: one photo, type and size. Only people may set the look, not fridge screens.
  const { data: isPerson } = await userDb.rpc('is_household_person', { hid: householdId });
  if (!isPerson) return fail(403, 'not_allowed');
  let body: { image?: unknown };
  try {
    body = await req.json();
  } catch {
    return fail(400, 'bad_request');
  }
  const img = body.image as { mediaType?: unknown; data?: unknown } | undefined;
  const mediaType = img?.mediaType;
  const data = img?.data;
  if (typeof data !== 'string' || !MEDIA_TYPES.includes(mediaType as MediaType)) return fail(400, 'bad_request');
  if ((data.length * 3) / 4 > appConfig.limits.maxScanImageMegabytes * 1024 * 1024) return fail(413, 'photo_too_large');

  // 3. Spending safety caps: a short burst window and the calendar month (packages/config).
  const limited = await checkLimits(
    userDb,
    householdId,
    'fridge_look',
    appConfig.limits.maxFridgeLooksPerHouseholdPerMonth,
    appConfig.burst.fridgeLooks,
  );
  if (limited) return fail(429, limited);

  const admin = createClient(url, serviceKey);
  const audit = (meta: Record<string, unknown>) =>
    admin.from('audit_log').insert({ household_id: householdId, actor: user.id, action: 'fridge_look', meta });

  // 4. No key yet: return the recorded sample so the flow can be tested end to end.
  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) {
    await audit({ mock: true });
    return reply(200, { mock: true, result: sample });
  }

  // 5. Ask Claude. Structured output guarantees the JSON shape; the app still checks every value.
  const client = new Anthropic({ apiKey, maxRetries: 1, timeout: 60_000 });
  try {
    const response = await client.messages.create({
      model: appConfig.ai.fridgeLookModel,
      max_tokens: 2000,
      system: SYSTEM_PROMPT,
      output_config: { effort: appConfig.ai.fridgeLookEffort, format: { type: 'json_schema', schema: OUTPUT_SCHEMA } },
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image' as const, source: { type: 'base64' as const, media_type: mediaType as MediaType, data } },
            { type: 'text' as const, text: USER_TEXT },
          ],
        },
      ],
    });

    const meta = {
      model: appConfig.ai.fridgeLookModel,
      prompt: PROMPT_VERSION,
      input_tokens: response.usage.input_tokens,
      output_tokens: response.usage.output_tokens,
      stop: response.stop_reason,
    };
    await audit(meta);

    if (response.stop_reason === 'refusal') return fail(422, 'could_not_read');
    if (response.stop_reason === 'max_tokens') return fail(422, 'could_not_read');
    const text = response.content.find((b) => b.type === 'text');
    if (!text || text.type !== 'text') return fail(502, 'could_not_read');
    let result: unknown;
    try {
      result = JSON.parse(text.text);
    } catch {
      return fail(502, 'could_not_read');
    }
    return reply(200, { mock: false, result });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return fail(429, 'busy');
    if (e instanceof Anthropic.AuthenticationError) {
      console.error('fridge-look: Anthropic key rejected');
      return fail(503, 'not_configured');
    }
    if (e instanceof Anthropic.APIError) {
      console.error('fridge-look: Anthropic API error', e.status);
      return fail(502, 'ai_unavailable');
    }
    console.error('fridge-look: unexpected error', e instanceof Error ? e.name : 'unknown');
    return fail(500, 'server_error');
  }
});
