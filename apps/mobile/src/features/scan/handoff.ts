// Hands a finished read from the fridge screen camera (fridge-scan) to the normal confirmation screen, so
// everything still goes through the same check-then-save step. Held in memory for one screen change only.
export type ScanHandoff = { kind: 'fridge' | 'receipt'; mock: boolean; result: unknown };

let pending: ScanHandoff | null = null;

export function setScanHandoff(h: ScanHandoff): void {
  pending = h;
}

/** Returns the waiting result for this kind of scan, once. */
export function takeScanHandoff(kind: ScanHandoff['kind']): ScanHandoff | null {
  if (!pending || pending.kind !== kind) return null;
  const h = pending;
  pending = null;
  return h;
}
