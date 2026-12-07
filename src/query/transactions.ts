import type { QueryClient, QueryKey } from "@tanstack/react-query";

export interface RowTransaction<T> {
  add?: T[];
  /** Partial rows keyed by id (the id field is read with `getRowId`). */
  update?: (Partial<T> & Record<string, unknown>)[];
  /** Row ids to remove. */
  remove?: string[];
  /** Where added rows go. Default "start". */
  addIndex?: "start" | "end";
}

/** Pure: apply a transaction to a row array. Returns the same array when nothing changed. */
export function applyRowTransaction<T>(rows: T[], tx: RowTransaction<T>, getRowId: (row: T) => string): T[] {
  let next = rows;
  if (tx.remove?.length) {
    const gone = new Set(tx.remove);
    next = next.filter((r) => !gone.has(getRowId(r)));
  }
  if (tx.update?.length) {
    const patches = new Map(tx.update.map((p) => [getRowId(p as T), p]));
    next = next.map((r) => {
      const p = patches.get(getRowId(r));
      return p ? { ...r, ...p } : r;
    });
  }
  if (tx.add?.length) next = tx.addIndex === "end" ? [...next, ...tx.add] : [...tx.add, ...next];
  return next;
}

type Paged<T> = { rows: T[]; rowCount?: number };
type Infinite<T> = { pages: Paged<T>[]; pageParams: unknown[] };

/** Apply a transaction to cached query data of either shape: `{ rows }` or infinite `{ pages: [{ rows }] }`. */
export function applyToQueryData<T>(data: unknown, tx: RowTransaction<T>, getRowId: (row: T) => string): unknown {
  if (!data || typeof data !== "object") return data;
  const d = data as Partial<Paged<T> & Infinite<T>>;
  const delta = (tx.add?.length ?? 0) - (tx.remove?.length ?? 0);
  if (Array.isArray(d.pages)) {
    const pages = d.pages.map((p, i) => ({
      ...p,
      rows: applyRowTransaction(p.rows, i === 0 ? tx : { update: tx.update, remove: tx.remove }, getRowId),
      ...(typeof p.rowCount === "number" ? { rowCount: p.rowCount + delta } : null),
    }));
    return { ...d, pages };
  }
  if (Array.isArray(d.rows)) {
    return { ...d, rows: applyRowTransaction(d.rows, tx, getRowId), ...(typeof d.rowCount === "number" ? { rowCount: d.rowCount + delta } : null) };
  }
  return data;
}

/** Update every cached query under `queryKey` (all pages, sorts and filters) in place. */
export function applyTransaction<T>(queryClient: QueryClient, queryKey: QueryKey, tx: RowTransaction<T>, getRowId: (row: T) => string) {
  queryClient.setQueriesData({ queryKey }, (data: unknown) => applyToQueryData(data, tx, getRowId));
}
