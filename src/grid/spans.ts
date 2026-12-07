import type { Range } from "@tanstack/react-virtual";
import { defaultRangeExtractor } from "@tanstack/react-virtual";

interface SpanTable {
  getCellSpanIndex(): { rowSpans: Record<string, Int32Array>; colSpans: unknown[] };
}
interface SpanRow { _cellSpanRowIndex?: number }

/** True when any visible column currently merges rows. */
export function hasRowSpans(table: unknown): boolean {
  const idx = (table as SpanTable).getCellSpanIndex?.();
  if (!idx) return false;
  for (const _ in idx.rowSpans) return true; // eslint-disable-line no-unreachable-loop
  return false;
}

/**
 * Virtual range that also contains the anchor row of every merged cell that is visible but whose anchor is
 * scrolled out of view, so a tall merged cell never disappears with its first row.
 * `centerRows` are the rows the virtualizer indexes (pinned rows are separate sections, runs never cross them).
 */
export function spanRangeExtractor(table: unknown, centerRows: unknown[]) {
  return (range: Range): number[] => {
    const base = defaultRangeExtractor(range);
    const idx = (table as SpanTable).getCellSpanIndex?.();
    if (!idx || base.length === 0) return base;
    const cols = Object.values(idx.rowSpans);
    if (cols.length === 0) return base;
    const first = base[0]!;
    const row = centerRows[first] as SpanRow | undefined;
    const g0 = row?._cellSpanRowIndex;
    if (g0 === undefined) return base;
    let earliest = first;
    for (const spans of cols) {
      let g = g0;
      while (g > 0 && spans[g] === 0) g--;
      earliest = Math.min(earliest, first - (g0 - g));
    }
    if (earliest >= first) return base;
    const extra: number[] = [];
    for (let i = Math.max(0, earliest); i < first; i++) extra.push(i);
    return [...extra, ...base];
  };
}
