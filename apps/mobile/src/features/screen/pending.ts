// Offline-tolerant stock edits for the fridge screen (Milestone 7). Each edit gets its id once, so sending it
// again after a dropped connection is harmless (record_stock_change ignores a repeated id). Edits waiting to be
// sent are shown at once via withPending in @fresh/domain. Kept in memory: an app restart while offline loses
// unsent edits (noted in the PR; a stored queue is a later step).
import { useCallback, useEffect, useRef, useState } from 'react';
import { randomUUID } from 'expo-crypto';
import type { PendingChange } from '@fresh/domain';
import { useStock } from '@/features/stock/stock';

const RETRY_MS = 20_000;
const isNetwork = (e: unknown) => /connection|network|fetch/i.test((e as Error)?.message ?? '');

export function usePendingChanges() {
  const { recordChange } = useStock();
  const queue = useRef<PendingChange[]>([]);
  const sending = useRef(false);
  const [pending, setPending] = useState<PendingChange[]>([]);
  const [failed, setFailed] = useState<string | null>(null);

  const drop = useCallback((entryId: string) => {
    queue.current = queue.current.filter((x) => x.entryId !== entryId);
    setPending(queue.current);
  }, []);

  const send = useCallback(async () => {
    if (sending.current) return;
    sending.current = true;
    try {
      for (const p of [...queue.current]) {
        try {
          await recordChange(p.itemId, p.delta, p.reason, undefined, p.entryId);
          drop(p.entryId);
        } catch (e) {
          if (isNetwork(e)) break; // keep it and the rest; try again later
          // Refused by the server (for example more than is left): drop it and say so.
          drop(p.entryId);
          setFailed((e as Error).message);
        }
      }
    } finally {
      sending.current = false;
    }
  }, [recordChange, drop]);

  const add = useCallback(
    (change: Omit<PendingChange, 'entryId'>) => {
      queue.current = [...queue.current, { ...change, entryId: randomUUID() }];
      setPending(queue.current);
      setFailed(null);
      void send();
    },
    [send],
  );

  const waiting = pending.length > 0;
  useEffect(() => {
    if (!waiting) return;
    const t = setInterval(() => void send(), RETRY_MS);
    return () => clearInterval(t);
  }, [waiting, send]);

  return { pending, add, failed, clearFailed: () => setFailed(null) };
}
