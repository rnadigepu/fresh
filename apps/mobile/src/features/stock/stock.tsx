// Fridge data for the household: items with balances, and the shopping list. Writes go through the server
// functions from migration 20261202010000 (one transaction each, safe to retry). Rules live in @fresh/domain.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { randomUUID } from 'expo-crypto';
import type { Dimension, ManualReason, StockItem, Unit } from '@fresh/domain';
import { supabase } from '@/lib/supabase';
import { useHousehold } from '@/features/household/household';

export type Item = StockItem & {
  category: string | null;
  displayUnit: Unit;
  caloriesPer100: number | null;
};

export type ShoppingItem = {
  id: string;
  itemId: string | null;
  name: string;
  quantityText: string | null;
  source: 'manual' | 'low_stock' | 'recipe';
  doneAt: string | null;
  createdAt: string;
};

export type NewItem = {
  name: string;
  category: string;
  dimension: Dimension;
  displayUnit: Unit;
  quantityBase: number;
  lowThresholdBase: number;
  caloriesPer100: number | null;
  expiryDate: string | null;
};

type StockState = { loading: boolean; error: string | null; items: Item[]; shopping: ShoppingItem[] };

type StockApi = StockState & {
  refresh: () => Promise<void>;
  addItem: (input: NewItem) => Promise<string>;
  recordChange: (
    itemId: string,
    deltaBase: number,
    reason: ManualReason,
    expiry?: { date: string | null },
  ) => Promise<void>;
  removeItem: (itemId: string, reason: 'used_up' | 'thrown_away') => Promise<void>;
  setShoppingDone: (id: string, done: boolean) => Promise<void>;
  addShoppingItem: (name: string, quantityText: string | null) => Promise<void>;
};

function check(error: { code?: string; message?: string } | null): void {
  if (!error) return;
  if (error.code === 'P0001' || /insufficient stock/i.test(error.message ?? '')) {
    throw new Error('That is more than is in the fridge. Check the amount.');
  }
  if (error.code === 'FR005') throw new Error('That item is no longer in the fridge. Pull down to refresh.');
  if (/network|fetch/i.test(error.message ?? '')) throw new Error('No connection. Check your internet and try again.');
  throw new Error('Something went wrong. Please try again.');
}

const Ctx = createContext<StockApi | null>(null);

export function StockProvider({ children }: { children: ReactNode }) {
  const { household } = useHousehold();
  const householdId = household?.id ?? null;
  const [state, setState] = useState<StockState>({ loading: true, error: null, items: [], shopping: [] });

  const refresh = useCallback(async () => {
    if (!householdId) {
      setState({ loading: false, error: null, items: [], shopping: [] });
      return;
    }
    const [items, balances, shopping] = await Promise.all([
      supabase.from('items').select('*').eq('household_id', householdId).is('archived_at', null),
      supabase.from('stock_balances').select('item_id, balance').eq('household_id', householdId),
      supabase.from('shopping_items').select('*').eq('household_id', householdId).order('created_at'),
    ]);
    const error = items.error ?? balances.error ?? shopping.error;
    if (error) {
      setState((s) => ({ ...s, loading: false, error: 'Could not load your fridge. Pull down to try again.' }));
      return;
    }
    const bal = new Map((balances.data ?? []).map((b) => [b.item_id, Number(b.balance ?? 0)]));
    setState({
      loading: false,
      error: null,
      items: (items.data ?? []).map((r) => ({
        id: r.id,
        name: r.name,
        category: r.category,
        dimension: r.dimension as Dimension,
        displayUnit: r.display_unit as Unit,
        lowThreshold: Number(r.low_threshold),
        caloriesPer100: r.calories_per_100 === null ? null : Number(r.calories_per_100),
        expiryDate: r.expiry_date,
        balance: bal.get(r.id) ?? 0,
      })),
      shopping: (shopping.data ?? []).map((r) => ({
        id: r.id,
        itemId: r.item_id,
        name: r.name,
        quantityText: r.quantity_text,
        source: r.source as ShoppingItem['source'],
        doneAt: r.done_at,
        createdAt: r.created_at,
      })),
    });
  }, [householdId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Live updates: another phone in the household changed something. Refresh, coalescing bursts.
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!householdId) return;
    const onChange = () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void refresh(), 300);
    };
    const filter = `household_id=eq.${householdId}`;
    const channel = supabase
      .channel(`stock-${householdId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stock_ledger', filter }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'items', filter }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shopping_items', filter }, onChange)
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [householdId, refresh]);

  const api = useMemo<StockApi>(
    () => ({
      ...state,
      refresh,
      async addItem(input) {
        if (!householdId) throw new Error('No household yet.');
        const id = randomUUID();
        const { error } = await supabase.rpc('add_item', {
          p_item_id: id,
          p_household: householdId,
          p_name: input.name,
          p_category: input.category,
          p_dimension: input.dimension,
          p_display_unit: input.displayUnit,
          p_quantity: input.quantityBase,
          p_low_threshold: input.lowThresholdBase,
          p_calories_per_100: input.caloriesPer100 ?? undefined,
          p_expiry: input.expiryDate ?? undefined,
        });
        check(error);
        await refresh();
        return id;
      },
      async recordChange(itemId, deltaBase, reason, expiry) {
        const { error } = await supabase.rpc('record_stock_change', {
          p_entry_id: randomUUID(),
          p_item: itemId,
          p_delta: deltaBase,
          p_reason: reason,
          p_expiry: expiry?.date ?? undefined,
          p_set_expiry: !!expiry,
        });
        check(error);
        await refresh();
      },
      async removeItem(itemId, reason) {
        const { error } = await supabase.rpc('remove_item', {
          p_entry_id: randomUUID(),
          p_item: itemId,
          p_reason: reason,
        });
        check(error);
        await refresh();
      },
      async setShoppingDone(id, done) {
        // Optimistic: tick at once, then save.
        setState((s) => ({
          ...s,
          shopping: s.shopping.map((x) => (x.id === id ? { ...x, doneAt: done ? new Date().toISOString() : null } : x)),
        }));
        const { error } = await supabase
          .from('shopping_items')
          .update({ done_at: done ? new Date().toISOString() : null })
          .eq('id', id);
        if (error) await refresh();
        check(error);
      },
      async addShoppingItem(name, quantityText) {
        if (!householdId) throw new Error('No household yet.');
        const { error } = await supabase
          .from('shopping_items')
          .insert({ household_id: householdId, name, quantity_text: quantityText, source: 'manual' });
        check(error);
        await refresh();
      },
    }),
    [state, refresh, householdId],
  );

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useStock(): StockApi {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStock must be used inside StockProvider');
  return v;
}
