"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

/** A row kept on screen for a moment after it left. `slide`: how far it travels while leaving (a sort moved it away), else it only fades. */
export interface Ghost<R> { row: R; start: number; key: number; slide?: number }

const LIFE = 260;
/** Long enough for the slide-in of rows that arrive because of a sort or filter. */
const SLIDE_LIFE = 520;
/** How long a row that left because of a sort stays mounted while it springs away. */
const GHOST_LIFE = 520;
const MIN_TRAVEL = 60;
const MAX_TRAVEL = 360;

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
  /** The rows currently rendered by the virtualizer, with their offsets. */
  visibleItems: () => { row: R; start: number }[];
}) {
  const { enabled, dataRows, rowHeight, fixedHeights, signature, visibleItems } = opts;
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
  const lastVisible = useRef<ReadonlyMap<string, { row: R; start: number }>>(new Map());
  useLayoutEffect(() => {
    const items = visibleItems();
    const ids = new Set(items.map((i) => i.row.id));
    if (enabled && lastSignature.current !== signature) {
      const fresh = items.filter((i) => !lastVisible.current.has(i.row.id)).map((i) => i.row.id);
      if (fresh.length) {
        setRising(new Set(fresh));
        clearTimeout(riseTimer.current);
        riseTimer.current = setTimeout(() => setRising(new Set()), SLIDE_LIFE);
      }
      // rows that were on screen and still exist, but a sort/filter moved them out of view: let them slide away
      if (fixedHeights) {
        const gone = [...lastVisible.current.values()].filter((i) => !ids.has(i.row.id));
        if (gone.length) {
          const index = new Map<string, number>();
          dataRows.forEach((r, i) => index.set(r.id, i));
          const leaving: Ghost<R>[] = [];
          for (const g of gone) {
            const j = index.get(g.row.id);
            if (j === undefined) continue; // removed rows are handled by the fade-out below
            const diff = j * rowHeight - g.start;
            const travel = Math.min(MAX_TRAVEL, Math.max(MIN_TRAVEL, Math.abs(diff))) * (diff < 0 ? -1 : 1);
            leaving.push({ row: g.row, start: g.start, key: seq.current++, slide: travel });
          }
          if (leaving.length) {
            setGhosts((cur) => [...cur, ...leaving]);
            clearTimeout(ghostTimer.current);
            ghostTimer.current = setTimeout(() => setGhosts([]), GHOST_LIFE);
          }
        }
      }
    }
    lastSignature.current = signature;
    lastVisible.current = new Map(items.map((i) => [i.row.id, i]));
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
    setGhosts((cur) => [...cur, ...removed]);
    clearTimeout(ghostTimer.current);
    ghostTimer.current = setTimeout(() => setGhosts([]), GHOST_LIFE);
  }, [dataRows]); // eslint-disable-line react-hooks/exhaustive-deps

  return { entering, ghosts };
}
