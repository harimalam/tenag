"use client";

import { useEffect, useRef, useState } from "react";
import type { GridState } from "./types";

/** Slices worth restoring. Selection and the current page index are intentionally left out. */
export type PersistedGridState = Pick<
  GridState, "sorting" | "columnFilters" | "globalFilter" | "columnVisibility" | "columnOrder" | "columnSizing" | "columnPinning"
> & { pageSize?: number };

export function pickPersisted(s: GridState): PersistedGridState {
  return {
    sorting: s.sorting, columnFilters: s.columnFilters, globalFilter: s.globalFilter,
    columnVisibility: s.columnVisibility, columnOrder: s.columnOrder, columnSizing: s.columnSizing,
    columnPinning: s.columnPinning, pageSize: s.pagination.pageSize,
  };
}

export const serializeState = (s: GridState) => JSON.stringify(pickPersisted(s));

/** Parse saved JSON defensively; returns undefined for anything malformed. */
export function parseState(json: string | null | undefined): Partial<GridState> | undefined {
  if (!json) return undefined;
  try {
    const p = JSON.parse(json) as Partial<PersistedGridState>;
    if (!p || typeof p !== "object") return undefined;
    const out: Partial<GridState> = {};
    if (Array.isArray(p.sorting)) out.sorting = p.sorting;
    if (Array.isArray(p.columnFilters)) out.columnFilters = p.columnFilters;
    if (typeof p.globalFilter === "string") out.globalFilter = p.globalFilter;
    if (p.columnVisibility && typeof p.columnVisibility === "object") out.columnVisibility = p.columnVisibility;
    if (Array.isArray(p.columnOrder)) out.columnOrder = p.columnOrder;
    if (p.columnSizing && typeof p.columnSizing === "object") out.columnSizing = p.columnSizing;
    if (p.columnPinning && typeof p.columnPinning === "object") out.columnPinning = p.columnPinning;
    if (typeof p.pageSize === "number") out.pagination = { pageIndex: 0, pageSize: p.pageSize };
    return out;
  } catch {
    return undefined;
  }
}

/**
 * Persist grid state (default: localStorage). Spread the result into <DataGrid>.
 * Restores after mount, so server and client render the same first HTML.
 */
export function useGridStatePersistence(key: string, opts: { storage?: Storage; debounce?: number } = {}) {
  const { debounce = 300 } = opts;
  const [restored, setRestored] = useState<Partial<GridState> | undefined>();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const storage = () => opts.storage ?? (typeof localStorage === "undefined" ? undefined : localStorage);

  useEffect(() => {
    setRestored(parseState(storage()?.getItem(key)));
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const onStateChange = (s: GridState) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      try { storage()?.setItem(key, serializeState(s)); } catch { /* quota / private mode */ }
    }, debounce);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  const reset = () => { storage()?.removeItem(key); setRestored(undefined); };
  return { initialState: restored, onStateChange, reset };
}

export interface SavedView { name: string; state: PersistedGridState }

/** Named views (sort, filters, columns) kept in localStorage. */
export function useGridViews(key = "tenag-views", storage?: Storage) {
  const [views, setViews] = useState<SavedView[]>([]);
  const store = () => storage ?? (typeof localStorage === "undefined" ? undefined : localStorage);
  useEffect(() => {
    try {
      const raw = JSON.parse(store()?.getItem(key) ?? "[]") as SavedView[];
      setViews(Array.isArray(raw) ? raw.filter((v) => v && typeof v.name === "string" && v.state) : []);
    } catch { setViews([]); }
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const write = (next: SavedView[]) => {
    setViews(next);
    try { store()?.setItem(key, JSON.stringify(next)); } catch { /* quota / private mode */ }
  };
  return {
    views,
    saveView: (name: string, state: GridState) => write([...views.filter((v) => v.name !== name), { name, state: pickPersisted(state) }]),
    deleteView: (name: string) => write(views.filter((v) => v.name !== name)),
    /** State to hand to `api.setState()` for a saved view. */
    getViewState: (name: string) => {
      const v = views.find((x) => x.name === name);
      return v ? parseState(JSON.stringify(v.state)) : undefined;
    },
  };
}
