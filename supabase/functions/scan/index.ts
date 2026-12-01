// Edge function: read a fridge or receipt photo with Claude and return the items it sees.
// - Photos are NEVER stored (owner decision 2026-12-02): read from the request, sent to the model, dropped.
// - The Anthropic key lives in Supabase secrets only. Without it, a recorded sample answer is returned
//   (marked mock: true) so the app can be built and tested before the key is added.
// - Thin by design: check the caller and limits, call the model, return its answer. The app checks and tidies
//   the answer with normaliseScanResult in packages/domain before anything is shown or saved.
// - Logs token counts to audit_log, never photo content or item names.
import Anthropic from 'npm:@anthropic-ai/sdk@1.10.0';
import { createClient } from 'npm:@supabase/supabase-js@2.120.0';
import { appConfig } from '../../../packages/config/src/index.ts';
import { OUTPUT_SCHEMA, PROMPT_VERSION, SYSTEM_PROMPT, userText } from './prompt-v1.ts';
import sampleFridge from './sample-fridge.json' with { type: 'json' };
import sampleReceipt from './sample-receipt.json' with { type: 'json' };

type Kind = 'fridge' | 'receipt';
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
  const { data: member } = await userDb.from('household_members').select('household_id').eq('user_id', user.id).maybeSingle();
  if (!member) return fail(403, 'no_household');
  const householdId = member.household_id as string;

  // 2. Check the request: kind, photo count, types and sizes.
  let body: { kind?: unknown; images?: unknown };
  try {
    body = await req.json();
  } catch {
    return fail(400, 'bad_request');
  }
  const kind = body.kind === 'receipt' ? 'receipt' : body.kind === 'fridge' ? 'fridge' : null;
  const images = Array.isArray(body.images) ? body.images : [];
  const maxPhotos = kind === 'receipt' ? appConfig.limits.maxPhotosPerReceipt : 1;
  if (!kind || images.length < 1 || images.length > maxPhotos) return fail(400, 'bad_request');
  const maxBytes = appConfig.limits.maxScanImageMegabytes * 1024 * 1024;
  const photos: { mediaType: MediaType; data: string }[] = [];
  for (const img of images) {
    const mediaType = (img as { mediaType?: unknown })?.mediaType;
    const data = (img as { data?: unknown })?.data;
    if (typeof data !== 'string' || !MEDIA_TYPES.includes(mediaType as MediaType)) return fail(400, 'bad_request');
    if ((data.length * 3) / 4 > maxBytes) return fail(413, 'photo_too_large');
    photos.push({ mediaType: mediaType as MediaType, data });
  }

  // 3. Spending safety cap per household per calendar month (UTC).
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  const { count } = await userDb
    .from('audit_log')
    .select('id', { count: 'exact', head: true })
    .eq('household_id', householdId)
    .eq('action', 'scan')
    .gte('created_at', monthStart);
  if ((count ?? 0) >= appConfig.limits.maxScansPerHouseholdPerMonth) return fail(429, 'monthly_limit');

  const admin = createClient(url, serviceKey);
  const audit = (meta: Record<string, unknown>) =>
    admin.from('audit_log').insert({ household_id: householdId, actor: user.id, action: 'scan', meta });

  // 4. No key yet: return the recorded sample so the flow can be tested end to end.
  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) {
    await audit({ kind, photos: photos.length, mock: true });
    return reply(200, { mock: true, result: kind === 'receipt' ? sampleReceipt : sampleFridge });
  }

  // 5. Ask Claude. Structured output guarantees the JSON shape; the app still checks every value.
  const client = new Anthropic({ apiKey, maxRetries: 1, timeout: 60_000 });
  try {
    const response = await client.messages.create({
      model: appConfig.ai.scanModel,
      max_tokens: 8000,
      system: SYSTEM_PROMPT,
      output_config: { effort: appConfig.ai.scanEffort, format: { type: 'json_schema', schema: OUTPUT_SCHEMA } },
      messages: [
        {
          role: 'user',
          content: [
            ...photos.map((p) => ({
              type: 'image' as const,
              source: { type: 'base64' as const, media_type: p.mediaType, data: p.data },
            })),
            { type: 'text' as const, text: userText(kind as Kind, photos.length) },
          ],
        },
      ],
    });

    const meta = {
      kind,
      photos: photos.length,
      model: appConfig.ai.scanModel,
      prompt: PROMPT_VERSION,
      input_tokens: response.usage.input_tokens,
      output_tokens: response.usage.output_tokens,
      stop: response.stop_reason,
    };
    await audit(meta);

    if (response.stop_reason === 'refusal') return fail(422, 'could_not_read');
    if (response.stop_reason === 'max_tokens') return fail(422, 'too_many_items');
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
      console.error('scan: Anthropic key rejected');
      return fail(503, 'not_configured');
    }
    if (e instanceof Anthropic.APIError) {
      console.error('scan: Anthropic API error', e.status);
      return fail(502, 'ai_unavailable');
    }
    console.error('scan: unexpected error', e instanceof Error ? e.name : 'unknown');
    return fail(500, 'server_error');
  }
});
