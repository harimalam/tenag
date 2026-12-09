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

const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === "object" && !Array.isArray(v);
const isStringArray = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");
const recordOf = <V>(v: unknown, ok: (x: unknown) => x is V): Record<string, V> | undefined =>
  isRecord(v) && Object.values(v).every(ok) ? (v as Record<string, V>) : undefined;
const isBoolean = (x: unknown): x is boolean => typeof x === "boolean";
const isWidth = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x) && x > 0;

/**
 * Parse saved JSON defensively. Saved state may be old, hand-edited or from another grid, so every slice is checked
 * down to its entries; a slice that does not fit is dropped (the grid keeps its default) instead of reaching the table.
 */
export function parseState(json: string | null | undefined): Partial<GridState> | undefined {
  if (!json) return undefined;
  let p: unknown;
  try {
    p = JSON.parse(json);
  } catch {
    return undefined;
  }
  if (!isRecord(p)) return undefined;
  const out: Partial<GridState> = {};
  if (Array.isArray(p.sorting) && p.sorting.every((s) => isRecord(s) && typeof s.id === "string" && typeof s.desc === "boolean")) {
    out.sorting = p.sorting as GridState["sorting"];
  }
  if (Array.isArray(p.columnFilters) && p.columnFilters.every((f) => isRecord(f) && typeof f.id === "string" && "value" in f)) {
    out.columnFilters = p.columnFilters as GridState["columnFilters"];
  }
  if (typeof p.globalFilter === "string") out.globalFilter = p.globalFilter;
  const visibility = recordOf(p.columnVisibility, isBoolean);
  if (visibility) out.columnVisibility = visibility;
  if (isStringArray(p.columnOrder)) out.columnOrder = p.columnOrder;
  const sizing = recordOf(p.columnSizing, isWidth);
  if (sizing) out.columnSizing = sizing;
  const pin = p.columnPinning;
  if (isRecord(pin) && (pin.start === undefined || isStringArray(pin.start)) && (pin.end === undefined || isStringArray(pin.end))) {
    out.columnPinning = { start: pin.start ?? [], end: pin.end ?? [] };
  }
  if (typeof p.pageSize === "number" && Number.isInteger(p.pageSize) && p.pageSize > 0) out.pagination = { pageIndex: 0, pageSize: p.pageSize };
  return out;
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
