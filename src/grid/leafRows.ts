// The status bar and the totals footer read every row (100k+ in a big grid) and re-render on each scroll step.
// TanStack hands out the same row-model array until the data, filters or grouping change, so what is derived from it
// is cached by that array: scrolling then costs nothing here.

interface GroupableRow<R> { getIsGrouped(): boolean; subRows: R[] }

const leaves = new WeakMap<object, unknown[]>();

/** The rows with group rows flattened away. Returns the same array (no copy) when nothing is grouped. */
export function leafRows<R extends GroupableRow<R>>(list: R[]): R[] {
  const hit = leaves.get(list);
  if (hit) return hit as R[];
  const flat = (l: R[]): R[] => l.flatMap((r) => (r.getIsGrouped() ? flat(r.subRows) : [r]));
  const out = list.some((r) => r.getIsGrouped()) ? flat(list) : list;
  leaves.set(list, out);
  return out;
}

const selected = new WeakMap<object, { state: unknown; out: unknown[] }>();
const NONE: never[] = [];

/** The selected rows among `rows`; no scan at all while nothing is selected. */
export function selectedRows<R extends { getIsSelected(): boolean }>(rows: R[], rowSelection: Record<string, boolean>): R[] {
  if (Object.keys(rowSelection).length === 0) return NONE;
  const hit = selected.get(rows);
  if (hit && hit.state === rowSelection) return hit.out as R[];
  const out = rows.filter((r) => r.getIsSelected());
  selected.set(rows, { state: rowSelection, out });
  return out;
}
