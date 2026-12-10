"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

export interface Ghost<R> { row: R; start: number; key: number }

const LIFE = 260;
/** Long enough for the slide-in of rows that arrive because of a sort or filter. */
const SLIDE_LIFE = 420;

/**
 * Detects rows that appeared / disappeared because the DATA changed (not because of scrolling) so they can
 * fade in, and removed rows can fade out where they used to be. Page changes (most rows replaced) are ignored.
 *
 * A change of `signature` (sort or filter) also animates the rows that become visible because of it: rows already on
 * screen slide to their new place through the row's CSS transition, so the newcomers rise in to match.
 */
export function useRowTransitions<R extends { id: string }>(opts: {
  enabled: boolean;
  dataRows: R[]; // rows currently in the row model, in render order
  rowHeight: number;
  fixedHeights: boolean;
  /** Changes whenever the sort or filter changes. */
  signature: string;
  /** Ids of the rows currently rendered by the virtualizer. */
  visibleIds: () => string[];
}) {
  const { enabled, dataRows, rowHeight, fixedHeights, signature, visibleIds } = opts;
  const prev = useRef<R[] | null>(null);
  const [added, setEntering] = useState<ReadonlySet<string>>(new Set());
  const [rising, setRising] = useState<ReadonlySet<string>>(new Set());
  const [ghosts, setGhosts] = useState<Ghost<R>[]>([]);
  const seq = useRef(0);
  const enterTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const ghostTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const riseTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => { clearTimeout(enterTimer.current); clearTimeout(ghostTimer.current); clearTimeout(riseTimer.current); }, []);

  // runs on every commit, but only sets state when the sort/filter signature changed
  const lastSignature = useRef(signature);
  const lastVisible = useRef<ReadonlySet<string>>(new Set());
  useLayoutEffect(() => {
    const ids = visibleIds();
    if (enabled && lastSignature.current !== signature) {
      const fresh = ids.filter((id) => !lastVisible.current.has(id));
      if (fresh.length) {
        setRising(new Set(fresh));
        clearTimeout(riseTimer.current);
        riseTimer.current = setTimeout(() => setRising(new Set()), SLIDE_LIFE);
      }
    }
    lastSignature.current = signature;
    lastVisible.current = new Set(ids);
  });
  const entering = useMemo<ReadonlySet<string>>(() => (rising.size ? new Set([...added, ...rising]) : added), [added, rising]);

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
