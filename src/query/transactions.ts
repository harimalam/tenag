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

/**
 * Map the rows of cached query data of either shape: `{ rows }` or infinite `{ pages: [{ rows }] }`.
 * Returns `data` itself when no page changed, so callers can skip queries the update does not touch.
 */
function mapQueryRows<T>(data: unknown, mapRows: (rows: T[], page: number) => T[], rowCountDelta = 0): unknown {
  if (!data || typeof data !== "object") return data;
  const d = data as Partial<Paged<T> & Infinite<T>>;
  const mapPage = <P extends Paged<T>>(p: P, i: number): P => {
    const rows = mapRows(p.rows, i);
    if (rows === p.rows && rowCountDelta === 0) return p;
    return { ...p, rows, ...(typeof p.rowCount === "number" ? { rowCount: p.rowCount + rowCountDelta } : null) };
  };
  if (Array.isArray(d.pages)) {
    const pages = d.pages.map(mapPage);
    return pages.every((p, i) => p === d.pages![i]) ? data : { ...d, pages };
  }
  if (Array.isArray(d.rows)) {
    const page = mapPage(d as Paged<T>, 0);
    return page === d ? data : page;
  }
  return data;
}

/** Apply a transaction to cached query data of either shape: `{ rows }` or infinite `{ pages: [{ rows }] }`. */
export function applyToQueryData<T>(data: unknown, tx: RowTransaction<T>, getRowId: (row: T) => string): unknown {
  const delta = (tx.add?.length ?? 0) - (tx.remove?.length ?? 0);
  // added rows go to the first page only
  return mapQueryRows<T>(data, (rows, page) => applyRowTransaction(rows, page === 0 ? tx : { update: tx.update, remove: tx.remove }, getRowId), delta);
}

/**
 * Replace one row, found by id, in every cached query under `queryKey` that holds it. `update` gets the row as it is
 * cached now. Queries without the row are left alone, so they keep their data and `dataUpdatedAt`.
 */
export function updateCachedRow<T>(queryClient: QueryClient, queryKey: QueryKey, rowId: string, getRowId: (row: T) => string, update: (row: T) => T) {
  const replaceRow = (rows: T[]) => {
    const i = rows.findIndex((r) => getRowId(r) === rowId);
    if (i < 0) return rows;
    const updated = update(rows[i]!);
    if (updated === rows[i]) return rows;
    const next = rows.slice();
    next[i] = updated;
    return next;
  };
  for (const [key, data] of queryClient.getQueriesData({ queryKey })) {
    const next = mapQueryRows<T>(data, replaceRow);
    if (next !== data) queryClient.setQueryData(key, next);
  }
}

/** Update every cached query under `queryKey` (all pages, sorts and filters) in place. */
export function applyTransaction<T>(queryClient: QueryClient, queryKey: QueryKey, tx: RowTransaction<T>, getRowId: (row: T) => string) {
  queryClient.setQueriesData({ queryKey }, (data: unknown) => applyToQueryData(data, tx, getRowId));
}
