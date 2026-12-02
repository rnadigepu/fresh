// Spending safety caps for the AI endpoints, counted from audit_log (written only by the server).
// Two limits per household: a monthly cap (calendar month, UTC) and a short burst window, so a stuck button
// or a script cannot burn through the month in minutes. Values live in packages/config.
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2.120.0';
import { appConfig } from '../../../packages/config/src/index.ts';

export type LimitCode = 'monthly_limit' | 'too_fast';

async function countSince(db: SupabaseClient, householdId: string, action: string, since: string): Promise<number> {
  const { count } = await db
    .from('audit_log')
    .select('id', { count: 'exact', head: true })
    .eq('household_id', householdId)
    .eq('action', action)
    .gte('created_at', since);
  return count ?? 0;
}

/** null when the call may go ahead; otherwise the error code to return with HTTP 429. */
export async function checkLimits(
  db: SupabaseClient,
  householdId: string,
  action: string,
  monthlyMax: number,
  burstMax: number,
): Promise<LimitCode | null> {
  const now = new Date();
  const burstStart = new Date(now.getTime() - appConfig.burst.windowMinutes * 60_000).toISOString();
  if ((await countSince(db, householdId, action, burstStart)) >= burstMax) return 'too_fast';
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  if ((await countSince(db, householdId, action, monthStart)) >= monthlyMax) return 'monthly_limit';
  return null;
}
