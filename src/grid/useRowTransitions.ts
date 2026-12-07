"use client";

import { useEffect, useRef, useState } from "react";

export interface Ghost<R> { row: R; start: number; key: number }

const LIFE = 260;

/**
 * Detects rows that appeared / disappeared because the DATA changed (not because of scrolling) so they can
 * fade in, and removed rows can fade out where they used to be. Page changes (most rows replaced) are ignored.
 */
export function useRowTransitions<R extends { id: string }>(opts: {
  enabled: boolean;
  dataRows: R[]; // rows currently in the row model, in render order
  rowHeight: number;
  fixedHeights: boolean;
}) {
  const { enabled, dataRows, rowHeight, fixedHeights } = opts;
  const prev = useRef<R[] | null>(null);
  const [entering, setEntering] = useState<ReadonlySet<string>>(new Set());
  const [ghosts, setGhosts] = useState<Ghost<R>[]>([]);
  const seq = useRef(0);
  const enterTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const ghostTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => { clearTimeout(enterTimer.current); clearTimeout(ghostTimer.current); }, []);

  useEffect(() => {
    const before = prev.current;
    prev.current = dataRows;
    if (!enabled || !before || before === dataRows) return;
    const nowIds = new Set(dataRows.map((r) => r.id));
    const beforeIds = new Set(before.map((r) => r.id));
    const added = dataRows.filter((r) => !beforeIds.has(r.id));
    const changed = added.length + before.filter((r) => !nowIds.has(r.id)).length;
    // a page change / full reload replaces most rows: do not animate that
    if (changed === 0 || changed > Math.max(3, before.length * 0.5)) return;
    if (added.length) {
      setEntering(new Set(added.map((r) => r.id)));
      clearTimeout(enterTimer.current);
      enterTimer.current = setTimeout(() => setEntering(new Set()), LIFE);
    }
  }, [dataRows]); // eslint-disable-line react-hooks/exhaustive-deps

  // ghosts are computed in a separate effect so entering cleanup does not cancel them
  const prevForGhost = useRef<R[] | null>(null);
  useEffect(() => {
    const before = prevForGhost.current;
    prevForGhost.current = dataRows;
    if (!enabled || !fixedHeights || !before || before === dataRows) return;
    const nowIds = new Set(dataRows.map((r) => r.id));
    const removed: Ghost<R>[] = [];
    before.forEach((r, i) => { if (!nowIds.has(r.id)) removed.push({ row: r, start: i * rowHeight, key: seq.current++ }); });
    if (removed.length === 0 || removed.length > Math.max(3, before.length * 0.5)) return;
    setGhosts(removed);
    clearTimeout(ghostTimer.current);
    ghostTimer.current = setTimeout(() => setGhosts([]), LIFE);
  }, [dataRows]); // eslint-disable-line react-hooks/exhaustive-deps

  return { entering, ghosts };
}
