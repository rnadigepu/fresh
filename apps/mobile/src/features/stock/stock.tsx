// Fridge data for the household: items with balances, and the shopping list. Writes go through the server
// functions from migration 20261202010000 (one transaction each, safe to retry). Rules live in @fresh/domain.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { randomUUID } from 'expo-crypto';
import {
  normaliseItemName,
  parseFoodIcon,
  parseLocation,
  type Location,
  type FoodIcon,
  type Dimension,
  type ManualReason,
  type StockItem,
  type Unit,
} from '@fresh/domain';
import { supabase } from '@/lib/supabase';
import { useHousehold } from '@/features/household/household';
import { estimateMissingPrices } from '@/features/savings/savings';

export type Item = StockItem & {
  category: string | null;
  displayUnit: Unit;
  caloriesPer100: number | null;
  /** A picture a person chose; null means automatic from the name. */
  icon: FoodIcon | null;
  /** Where it is kept; null when not set. */
  location: Location | null;
  /** Cents per g, ml or item; null when unknown. An estimate unless it came from a receipt. */
  unitPriceCents: number | null;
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

/** One confirmed scan line, ready for confirm_scan. Ids are made once per line so a retry changes nothing. */
export type ScanConfirmLine = {
  entryId: string;
  itemId: string | null;
  newItemId: string;
  name: string;
  category: string;
  dimension: Dimension;
  displayUnit: Unit;
  quantityBase: number;
  lowThresholdBase: number;
  expiryDate: string | null;
  priceCents: number | null;
};

type StockState = {
  loading: boolean;
  error: string | null;
  items: Item[];
  shopping: ShoppingItem[];
  /** When data last loaded successfully (ms since epoch). */
  lastSyncedAt: number | null;
  /** The live update channel is connected. */
  connected: boolean;
};

type StockApi = StockState & {
  refresh: () => Promise<void>;
  addItem: (input: NewItem) => Promise<string>;
  /** Resolves to the id of the change, for undoTake. */
  recordChange: (
    itemId: string,
    deltaBase: number,
    reason: ManualReason,
    expiry?: { date: string | null },
    /** Pass the same id when retrying, so a change sent twice is applied once. */
    entryId?: string,
  ) => Promise<string>;
  removeItem: (itemId: string, reason: 'used_up' | 'thrown_away') => Promise<string>;
  /** Puts back food that was used up, binned or removed, by the id recordChange or removeItem gave. Safe to repeat. */
  undoTake: (itemId: string, entryId: string) => Promise<void>;
  /** Where the item is kept, or null to clear it. */
  setItemLocation: (itemId: string, location: Location | null) => Promise<void>;
  /** Choose a picture for an item, or null to go back to automatic. */
  setItemIcon: (itemId: string, icon: FoodIcon | null) => Promise<void>;
  /** Rename an item; its open shopping list lines take the new name too. */
  renameItem: (itemId: string, name: string) => Promise<void>;
  setShoppingDone: (id: string, done: boolean) => Promise<void>;
  /** Take a line off the shopping list. A low-stock line returns at that item's next stock change if still low. */
  removeShoppingItem: (id: string) => Promise<void>;
  /** After the shop: everything ticked off leaves the list. */
  clearDoneShopping: () => Promise<void>;
  /**
   * Lines taken off the list, newest first, for Undo (owner request 2026-12-20). Kept in memory only, so they are
   * forgotten when the app is fully closed.
   */
  removedShopping: ShoppingItem[][];
  /** Puts the most recently removed lines back on the list. */
  undoRemoveShopping: () => Promise<void>;
  addShoppingItem: (name: string, quantityText: string | null) => Promise<void>;
  confirmScan: (reason: 'scan_confirmed' | 'bought', lines: ScanConfirmLine[]) => Promise<void>;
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
  const [state, setState] = useState<StockState>({
    loading: true,
    error: null,
    items: [],
    shopping: [],
    lastSyncedAt: null,
    connected: false,
  });
  // What Undo can bring back, newest first, per household. Memory only: a full app close forgets it.
  const [removed, setRemoved] = useState<{ householdId: string; lines: ShoppingItem[] }[]>([]);
  const remember = useCallback(
    (lines: ShoppingItem[]) => {
      if (householdId && lines.length) setRemoved((r) => [{ householdId, lines }, ...r].slice(0, 20));
    },
    [householdId],
  );

  const refresh = useCallback(async () => {
    if (!householdId) return; // no household: the provider shows empty data (see below)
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
    setState((prev) => ({
      ...prev,
      lastSyncedAt: Date.now(),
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
        icon: parseFoodIcon(r.icon),
        location: parseLocation(r.location),
        unitPriceCents: r.unit_price_cents === null ? null : Number(r.unit_price_cents),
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
    }));
  }, [householdId]);

  // Load, then stay live: the first load runs once the live channel is ready (or has failed, so data still
  // loads without live updates); after that another phone's change triggers a refresh, coalescing bursts.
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
      .subscribe((status) => {
        setState((s) => ({ ...s, connected: status === 'SUBSCRIBED' }));
        if (status === 'SUBSCRIBED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') void refresh();
      });
    return () => {
      void supabase.removeChannel(channel);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [householdId, refresh]);

  const api = useMemo<StockApi>(
    () => ({
      ...(householdId
        ? state
        : { loading: false, error: null, items: [], shopping: [], lastSyncedAt: null, connected: false }),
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
        void estimateMissingPrices(); // typical price for the new item, in the background
        return id;
      },
      async recordChange(itemId, deltaBase, reason, expiry, entryId = randomUUID()) {
        const { error } = await supabase.rpc('record_stock_change', {
          p_entry_id: entryId,
          p_item: itemId,
          p_delta: deltaBase,
          p_reason: reason,
          p_expiry: expiry?.date ?? undefined,
          p_set_expiry: !!expiry,
        });
        check(error);
        await refresh();
        return entryId;
      },
      async removeItem(itemId, reason) {
        const entryId = randomUUID();
        const { error } = await supabase.rpc('remove_item', {
          p_entry_id: entryId,
          p_item: itemId,
          p_reason: reason,
        });
        check(error);
        await refresh();
        return entryId;
      },
      async undoTake(itemId, entryId) {
        const { error } = await supabase.rpc('undo_stock_take', { p_entry_id: entryId, p_item: itemId });
        check(error);
        await refresh();
      },
      async setItemLocation(itemId, location) {
        const { error } = await supabase.from('items').update({ location }).eq('id', itemId);
        check(error);
        await refresh();
      },
      async setItemIcon(itemId, icon) {
        const { error } = await supabase
          .from('items')
          .update({ icon: parseFoodIcon(icon) })
          .eq('id', itemId);
        check(error);
        await refresh();
      },
      async renameItem(itemId, name) {
        const clean = normaliseItemName(name);
        if (!clean) throw new Error('Enter a name of 1 to 80 characters.');
        const { error } = await supabase.rpc('rename_item', { p_item: itemId, p_name: clean });
        check(error);
        await refresh();
      },
      async removeShoppingItem(id) {
        // Optimistic: gone at once, then saved. If saving fails, the line comes straight back.
        const line = state.shopping.find((x) => x.id === id);
        setState((s) => ({ ...s, shopping: s.shopping.filter((x) => x.id !== id) }));
        const { error } = await supabase.from('shopping_items').delete().eq('id', id);
        if (error && line) {
          setState((s) => (s.shopping.some((x) => x.id === id) ? s : { ...s, shopping: [...s.shopping, line] }));
        }
        check(error);
        if (line) remember([line]);
      },
      async clearDoneShopping() {
        if (!householdId) return;
        const ids = state.shopping.filter((x) => x.doneAt).map((x) => x.id);
        if (!ids.length) return;
        // Optimistic: gone at once, then saved. If saving fails, the list is read again.
        setState((s) => ({ ...s, shopping: s.shopping.filter((x) => !ids.includes(x.id)) }));
        const lines = state.shopping.filter((x) => ids.includes(x.id));
        const { error } = await supabase.from('shopping_items').delete().in('id', ids);
        if (error) await refresh();
        check(error);
        remember(lines);
      },
      removedShopping: removed.filter((b) => b.householdId === householdId).map((b) => b.lines),
      async undoRemoveShopping() {
        const batch = removed.find((b) => b.householdId === householdId);
        if (!batch || !householdId) return;
        setRemoved((r) => r.filter((b) => b !== batch));
        // Optimistic: back at once, with the same ids, ticks and dates as before.
        setState((s) => ({
          ...s,
          // Back in their old places: the list is kept in the order the lines were first added.
          shopping: [...s.shopping, ...batch.lines.filter((l) => !s.shopping.some((x) => x.id === l.id))].sort((p, q) =>
            p.createdAt.localeCompare(q.createdAt),
          ),
        }));
        const rows = batch.lines.map((l) => ({
          id: l.id,
          household_id: householdId,
          item_id: l.itemId,
          name: l.name,
          quantity_text: l.quantityText,
          source: l.source,
          done_at: l.doneAt,
          created_at: l.createdAt,
        }));
        const { error } = await supabase.from('shopping_items').upsert(rows, { onConflict: 'id', ignoreDuplicates: true });
        if (error) {
          // One line may clash with a newer automatic low-stock line for the same food; put back the rest.
          for (const row of rows) await supabase.from('shopping_items').upsert(row, { onConflict: 'id', ignoreDuplicates: true });
          await refresh();
        }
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
      async confirmScan(reason, lines) {
        if (!householdId) throw new Error('No household yet.');
        const { error } = await supabase.rpc('confirm_scan', {
          p_household: householdId,
          p_reason: reason,
          p_lines: lines.map((l) =>
            l.itemId
              ? {
                  entry_id: l.entryId,
                  item_id: l.itemId,
                  quantity: l.quantityBase,
                  expiry: l.expiryDate,
                  price_cents: l.priceCents,
                }
              : {
                  entry_id: l.entryId,
                  new_item_id: l.newItemId,
                  name: l.name,
                  category: l.category,
                  dimension: l.dimension,
                  display_unit: l.displayUnit,
                  quantity: l.quantityBase,
                  low_threshold: l.lowThresholdBase,
                  expiry: l.expiryDate,
                  price_cents: l.priceCents,
                },
          ),
        });
        check(error);
        await refresh();
        void estimateMissingPrices(); // typical prices for new items without a receipt price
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
    [state, refresh, householdId, removed, remember],
  );

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useStock(): StockApi {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStock must be used inside StockProvider');
  return v;
}
