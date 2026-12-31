// Data for the Savings screen: recent stock history and item prices. Rules (what counts as saved or wasted,
// weekly windows, the loop) live in @fresh/domain/savings; this file only loads data.
// Removed items are included on purpose: food thrown away and then removed still counts as waste.
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  shiftDate,
  withoutUndone,
  type Dimension,
  type PricedItem,
  type Reason,
  type SavingsEntry,
} from '@fresh/domain';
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

export type NamedItem = PricedItem & { name: string; category: string | null; icon: string | null };
type SavingsData = { loading: boolean; error: string | null; entries: SavingsEntry[]; items: NamedItem[] };

type LedgerRow = {
  id: string;
  item_id: string;
  delta: number;
  reason: string;
  ref_id: string | null;
  created_at: string;
};
/** Items whose price was already asked for since the app started. */
const askedForPrice = new Set<string>();

const PAGE = 1000; // the server returns at most this many rows at once
const MAX_PAGES = 10;

/** Every stock change since a moment, page by page, newest first. */
async function loadLedger(householdId: string, since: string): Promise<LedgerRow[] | null> {
  const rows: LedgerRow[] = [];
  for (let p = 0; p < MAX_PAGES; p++) {
    const { data, error } = await supabase
      .from('stock_ledger')
      .select('id, item_id, delta, reason, ref_id, created_at')
      .eq('household_id', householdId)
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .order('id')
      .range(p * PAGE, (p + 1) * PAGE - 1);
    if (error) return null;
    rows.push(...(data ?? []));
    if ((data ?? []).length < PAGE) break;
  }
  return rows;
}

export function useSavingsData(): SavingsData & { reload: () => Promise<void> } {
  const { household } = useHousehold();
  const householdId = household?.id ?? null;
  const [data, setData] = useState<SavingsData>({ loading: true, error: null, entries: [], items: [] });

  const reload = useCallback(async () => {
    if (!householdId) return;
    const today = localToday();
    // This year so far, plus last month in January.
    const yearStart = `${today.slice(0, 4)}-01-01`;
    const lastMonth = `${shiftDate(`${today.slice(0, 7)}-01`, -1).slice(0, 7)}-01`;
    const from = [yearStart, lastMonth].sort()[0]!;
    const since = new Date(`${from}T00:00:00`).toISOString();
    const [ledger, items] = await Promise.all([
      loadLedger(householdId, since),
      supabase
        .from('items')
        .select('id, name, category, icon, dimension, unit_price_cents, price_is_estimate')
        .eq('household_id', householdId),
    ]);
    if (!ledger || items.error) {
      setData((d) => ({ ...d, loading: false, error: 'Could not load your savings. Pull down to try again.' }));
      return;
    }
    const priced = (items.data ?? []).map((i) => ({
      id: i.id,
      name: i.name,
      category: i.category,
      icon: i.icon,
      dimension: i.dimension as Dimension,
      unitPriceCents: i.unit_price_cents === null ? null : Number(i.unit_price_cents),
      priceIsEstimate: i.price_is_estimate,
    }));
    setData({
      loading: false,
      error: null,
      items: priced,
      entries: withoutUndone(
        ledger.map((l) => ({
          id: l.id,
          itemId: l.item_id,
          delta: Number(l.delta),
          reason: l.reason as Reason,
          refId: l.ref_id,
          date: localDate(new Date(l.created_at)),
        })),
      ),
    });
    // Once per item and app session (Home loads this too): fill in typical prices, then show them.
    const unasked = priced.filter((i) => i.unitPriceCents === null && !askedForPrice.has(i.id));
    if (unasked.length) {
      for (const i of unasked) askedForPrice.add(i.id);
      if ((await estimateMissingPrices()) > 0) await reload();
    }
  }, [householdId]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { ...data, reload };
}
