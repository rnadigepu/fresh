// Data for the Savings screen: recent stock history and item prices. Rules (what counts as saved or wasted,
// weekly windows, the loop) live in @fresh/domain/savings; this file only loads data.
// Removed items are included on purpose: food thrown away and then removed still counts as waste.
import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { shiftDate, type Dimension, type PricedItem, type Reason, type SavingsEntry } from '@fresh/domain';
import { supabase } from '@/lib/supabase';
import { localDate, localToday } from '@/lib/dates';
import { useHousehold } from '@/features/household/household';

/** Ask the server to estimate typical prices for items that have none. Best effort: failures are ignored. */
export async function estimateMissingPrices(): Promise<number> {
  try {
    const { data } = await supabase.functions.invoke('prices', { body: {} });
    return Number((data as { estimated?: number } | null)?.estimated ?? 0);
  } catch {
    return 0;
  }
}

type SavingsData = { loading: boolean; error: string | null; entries: SavingsEntry[]; items: PricedItem[] };

export function useSavingsData(): SavingsData & { reload: () => Promise<void> } {
  const { household } = useHousehold();
  const householdId = household?.id ?? null;
  const [data, setData] = useState<SavingsData>({ loading: true, error: null, entries: [], items: [] });
  const estimatedOnce = useRef(false);

  const reload = useCallback(async () => {
    if (!householdId) return;
    const today = localToday();
    // This month, plus four whole weeks for the waste chart.
    const monthStart = `${today.slice(0, 7)}-01`;
    const from = [monthStart, shiftDate(today, -28)].sort()[0]!;
    const since = new Date(`${from}T00:00:00`).toISOString();
    const [ledger, items] = await Promise.all([
      supabase
        .from('stock_ledger')
        .select('item_id, delta, reason, ref_id, created_at')
        .eq('household_id', householdId)
        .gte('created_at', since)
        .limit(5000),
      supabase
        .from('items')
        .select('id, dimension, unit_price_cents, price_is_estimate')
        .eq('household_id', householdId),
    ]);
    if (ledger.error || items.error) {
      setData((d) => ({ ...d, loading: false, error: 'Could not load your savings. Pull down to try again.' }));
      return;
    }
    const priced = (items.data ?? []).map((i) => ({
      id: i.id,
      dimension: i.dimension as Dimension,
      unitPriceCents: i.unit_price_cents === null ? null : Number(i.unit_price_cents),
      priceIsEstimate: i.price_is_estimate,
    }));
    setData({
      loading: false,
      error: null,
      items: priced,
      entries: (ledger.data ?? []).map((l) => ({
        itemId: l.item_id,
        delta: Number(l.delta),
        reason: l.reason as Reason,
        refId: l.ref_id,
        date: localDate(new Date(l.created_at)),
      })),
    });
    // Once per visit: fill in typical prices for items that have none, then show them.
    if (!estimatedOnce.current && priced.some((i) => i.unitPriceCents === null)) {
      estimatedOnce.current = true;
      if ((await estimateMissingPrices()) > 0) await reload();
    }
  }, [householdId]);

  useFocusEffect(
    useCallback(() => {
      estimatedOnce.current = false;
      void reload();
    }, [reload]),
  );

  return { ...data, reload };
}
