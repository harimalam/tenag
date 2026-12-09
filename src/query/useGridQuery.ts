"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  keepPreviousData, useInfiniteQuery, useMutation, useQueries, useQuery, useQueryClient, type QueryKey,
} from "@tanstack/react-query";
import type { CellEditEvent, GridState } from "../grid/types";
import { applyCellEdit } from "../grid/edit";
import { applyTransaction, updateCachedRow, type RowTransaction } from "./transactions";

export type ServerState = Pick<GridState, "sorting" | "columnFilters" | "globalFilter" | "pagination">;
export interface PageResult<T> { rows: T[]; rowCount: number }

const initialState = (pageSize: number): ServerState => ({
  sorting: [], columnFilters: [], globalFilter: "", pagination: { pageIndex: 0, pageSize },
});

/** Shared grid-state plumbing: keeps state in the hook, resets to page 0 when sort/filter changes. */
function useServerState(pageSize: number) {
  const [state, setState] = useState<ServerState>(() => initialState(pageSize));
  const prev = useRef(state);
  const onStateChange = useCallback((next: GridState) => {
    const p = prev.current;
    const filtersChanged = next.sorting !== p.sorting || next.columnFilters !== p.columnFilters || next.globalFilter !== p.globalFilter;
    const slice: ServerState = {
      sorting: next.sorting,
      columnFilters: next.columnFilters,
      globalFilter: next.globalFilter,
      pagination: filtersChanged && next.pagination.pageIndex === p.pagination.pageIndex
        ? { ...next.pagination, pageIndex: 0 }
        : next.pagination,
    };
    prev.current = slice;
    setState(slice);
  }, []);
  return { state, onStateChange };
}

export interface UseGridQueryOptions<T> {
  queryKey: QueryKey;
  /** Fetch one page. Every slice of grid state is in the query key, so results cache per sort/filter/page. */
  queryFn: (ctx: ServerState & { signal: AbortSignal }) => Promise<PageResult<T>>;
  pageSize?: number;
  staleTime?: number;
  enabled?: boolean;
}

/** Server-side sort / filter / pagination backed by TanStack Query. Spread `gridProps` into <DataGrid>. */
export function useGridQuery<T>(opts: UseGridQueryOptions<T>) {
  const { queryKey, queryFn, pageSize = 25, staleTime, enabled } = opts;
  const { state, onStateChange } = useServerState(pageSize);
  const query = useQuery({
    queryKey: [...queryKey, state],
    queryFn: ({ signal }) => queryFn({ ...state, signal }),
    placeholderData: keepPreviousData,
    staleTime,
    enabled,
  });
  const rows = useMemo(() => query.data?.rows ?? [], [query.data]);
  return {
    query,
    gridState: state,
    gridProps: {
      data: rows,
      serverSide: true as const,
      rowCount: query.data?.rowCount,
      loading: query.isPending,
      pagination: { pageSize },
      state,
      onStateChange,
    },
  };
}

export interface UseGridInfiniteQueryOptions<T> {
  queryKey: QueryKey;
  /** Fetch rows starting at `offset`. `rowCount` is the total on the server. */
  queryFn: (ctx: Omit<ServerState, "pagination"> & { offset: number; limit: number; signal: AbortSignal }) => Promise<PageResult<T>>;
  pageSize?: number;
  staleTime?: number;
}

/** Infinite scroll: rows load as the user nears the bottom. Spread `gridProps` into <DataGrid>. */
export function useGridInfiniteQuery<T>(opts: UseGridInfiniteQueryOptions<T>) {
  const { queryKey, queryFn, pageSize = 50, staleTime } = opts;
  const { state, onStateChange } = useServerState(pageSize);
  const query = useInfiniteQuery({
    queryKey: [...queryKey, "infinite", { sorting: state.sorting, columnFilters: state.columnFilters, globalFilter: state.globalFilter }],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      queryFn({ sorting: state.sorting, columnFilters: state.columnFilters, globalFilter: state.globalFilter, offset: pageParam, limit: pageSize, signal }),
    getNextPageParam: (last, all) => {
      const loaded = all.reduce((n, p) => n + p.rows.length, 0);
      return loaded < last.rowCount && last.rows.length > 0 ? loaded : undefined;
    },
    staleTime,
  });
  const rows = useMemo(() => query.data?.pages.flatMap((p) => p.rows) ?? [], [query.data]);
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query;
  return {
    query,
    gridProps: {
      data: rows,
      serverSide: true as const,
      rowCount: query.data?.pages[0]?.rowCount,
      loading: query.isPending,
      state,
      onStateChange,
      onEndReached: () => { if (hasNextPage && !isFetchingNextPage) void fetchNextPage(); },
    },
  };
}

/** Add / update / remove rows in every cached query under `queryKey`. */
export function useGridTransactions<T>(queryKey: QueryKey, getRowId: (row: T) => string) {
  const client = useQueryClient();
  return useCallback((tx: RowTransaction<T>) => applyTransaction(client, queryKey, tx, getRowId), [client, queryKey, getRowId]);
}

export interface UseOptimisticCellEditOptions<T> {
  queryKey: QueryKey;
  getRowId: (row: T) => string;
  /** Persist the edit. Reject to roll back. */
  mutationFn: (edit: CellEditEvent<T>) => Promise<unknown>;
  /**
   * Build the updated row for the cache. Default: `applyCellEdit`, which writes `edit.newValue` at the column's
   * `accessorKey`. Needed for `accessorFn` columns; without it their edits are saved but not shown until the refetch.
   */
  applyEdit?: (row: T, edit: CellEditEvent<T>) => T;
  /** Refetch after settle. Default true. */
  invalidate?: boolean;
}

/**
 * Returns an `onCellEdit` handler that updates the cache immediately, then saves.
 * If the save fails, only that cell goes back to its old value (other edits made meanwhile stay).
 */
export function useOptimisticCellEdit<T>(opts: UseOptimisticCellEditOptions<T>) {
  const { queryKey, getRowId, mutationFn, applyEdit, invalidate = true } = opts;
  const client = useQueryClient();
  const warned = useRef(new Set<string>());
  const canPatch = (edit: CellEditEvent<T>) => !!applyEdit || !!edit.field;
  const patch = (edit: CellEditEvent<T>, value: unknown, unlessReplaced = false) => {
    const next = { ...edit, newValue: value };
    updateCachedRow<T>(client, queryKey, edit.rowId, getRowId, (row) => {
      // a later edit of the same cell already replaced the failed value: keep that one
      if (unlessReplaced && !Object.is(readField(row, edit.field), edit.newValue)) return row;
      return applyEdit ? applyEdit(row, next) : applyCellEdit(row, next);
    });
  };
  const mutation = useMutation({
    mutationFn,
    onMutate: async (edit: CellEditEvent<T>) => {
      await client.cancelQueries({ queryKey });
      if (canPatch(edit)) patch(edit, edit.newValue);
      else if (!warned.current.has(edit.columnId)) {
        // once per column: a paste or fill sends one edit per cell
        warned.current.add(edit.columnId);
        console.warn(`[tenag] useOptimisticCellEdit: column "${edit.columnId}" has no accessorKey; pass applyEdit to show its edits before the save completes.`);
      }
    },
    onError: (_e, edit) => {
      // with a custom applyEdit the field cannot be read back, so the old value is restored as is
      if (canPatch(edit)) patch(edit, edit.oldValue, !applyEdit);
    },
    onSettled: () => (invalidate ? client.invalidateQueries({ queryKey }) : undefined),
  });
  return { onCellEdit: (edit: CellEditEvent<T>) => mutation.mutate(edit), mutation };
}

/** Value at a dotted `accessorKey` path. */
function readField(row: unknown, field: string | undefined): unknown {
  if (!field) return undefined;
  return field.split(".").reduce<unknown>((v, k) => (v !== null && typeof v === "object" ? (v as Record<string, unknown>)[k] : undefined), row);
}

export interface BlockRequest {
  startRow: number;
  endRow: number;
  sorting: GridState["sorting"];
  columnFilters: GridState["columnFilters"];
  globalFilter: string;
  advancedFilter: GridState["advancedFilter"];
  signal: AbortSignal;
}
export interface UseGridBlockQueryOptions<T> {
  queryKey: QueryKey;
  /** Fetch rows [startRow, endRow). `rowCount` is the total number of rows on the server. */
  queryFn: (req: BlockRequest) => Promise<PageResult<T>>;
  getRowId: (row: T, index: number) => string;
  /** Rows per request. Default 100. */
  blockSize?: number;
  staleTime?: number;
}

const PLACEHOLDER = "__tenagPlaceholder";
const isPlaceholder = (row: unknown) => !!row && typeof row === "object" && PLACEHOLDER in (row as object);

/**
 * Server-side row model: the grid knows the total row count, shows skeleton rows for what is not loaded yet and
 * fetches only the blocks the user scrolls to (any position, not just the next page). Sorting, filters, quick filter
 * and the advanced filter are sent to your API; changing them starts again from the top. Every block is cached by
 * TanStack Query. Spread `gridProps` into <DataGrid>.
 */
export function useGridBlockQuery<T>(opts: UseGridBlockQueryOptions<T>) {
  const { queryKey, queryFn, getRowId, blockSize = 100, staleTime } = opts;
  const [req, setReq] = useState<Pick<BlockRequest, "sorting" | "columnFilters" | "globalFilter" | "advancedFilter">>({
    sorting: [], columnFilters: [], globalFilter: "", advancedFilter: null,
  });
  const [wanted, setWanted] = useState<number[]>([0]);
  const prevReq = useRef(req);

  const onStateChange = useCallback((next: GridState) => {
    const p = prevReq.current;
    if (next.sorting === p.sorting && next.columnFilters === p.columnFilters && next.globalFilter === p.globalFilter && next.advancedFilter === p.advancedFilter) return;
    const slice = { sorting: next.sorting, columnFilters: next.columnFilters, globalFilter: next.globalFilter, advancedFilter: next.advancedFilter ?? null };
    prevReq.current = slice;
    setReq(slice);
    setWanted([0]); // new sort / filter: back to the top
  }, []);

  const onVisibleRowsChange = useCallback((first: number, last: number) => {
    const from = Math.max(0, Math.floor(first / blockSize) - 1); // one block of look-ahead each way
    const to = Math.floor(last / blockSize) + 1;
    const next: number[] = [];
    for (let b = from; b <= to; b++) next.push(b);
    setWanted((prev) => (prev.length === next.length && prev.every((b, i) => b === next[i]) ? prev : next));
  }, [blockSize]);

  // block 0 always loads: it carries rowCount
  const blockIds = useMemo(() => [...new Set([0, ...wanted])], [wanted]);
  const blocks = useQueries({
    queries: blockIds.map((b) => ({
      queryKey: [...queryKey, "block", req, blockSize, b],
      queryFn: ({ signal }: { signal: AbortSignal }) => queryFn({ ...req, startRow: b * blockSize, endRow: (b + 1) * blockSize, signal }),
      staleTime,
    })),
  });
  const first = blocks[0]?.data;
  const rowCount = first?.rowCount ?? 0;
  // which block sits at which index, and when each one last loaded: timestamps alone repeat (same millisecond)
  const loadedKey = blocks.map((b, i) => `${blockIds[i]}@${b.dataUpdatedAt}`).join(",");

  const data = useMemo(() => {
    const out = new Array<T>(rowCount);
    const loaded = new Map<number, T[]>();
    for (const [i, id] of blockIds.entries()) {
      const rows = blocks[i]?.data?.rows;
      if (rows) loaded.set(id, rows);
    }
    for (let i = 0; i < rowCount; i++) {
      const row = loaded.get(Math.floor(i / blockSize))?.[i % blockSize];
      out[i] = row ?? ({ [PLACEHOLDER]: true } as unknown as T);
    }
    return out;
  }, [rowCount, loadedKey, blockSize]); // eslint-disable-line react-hooks/exhaustive-deps -- loadedKey stands for blocks and blockIds

  return {
    blocks,
    gridProps: {
      data,
      serverSide: true as const,
      rowCount,
      loading: blocks[0]?.isPending ?? true,
      getRowId: (row: T, i: number) => (isPlaceholder(row) ? `__loading-${i}` : getRowId(row, i)),
      isPlaceholderRow: isPlaceholder as (row: T) => boolean,
      onVisibleRowsChange,
      state: { sorting: req.sorting, columnFilters: req.columnFilters, globalFilter: req.globalFilter },
      onStateChange,
    },
  };
}
