"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent as ReactMouseEvent } from "react";
import type { Column, Row, RowData } from "@tanstack/react-table";
import type { Virtualizer } from "@tanstack/react-virtual";
import type { GridFeatures } from "./features";
import { formatDateText } from "./dates";
import { getMeta } from "./filters";
import { fillRect, fillValues, parseTsv, rectOf, toTsv, type Rect } from "./range";

export interface CellRef { rowId: string; colId: string }
export type EditSource = "edit" | "paste" | "fill" | "undo" | "redo";
export interface CellEditEvent<T> {
  rowId: string;
  columnId: string;
  /**
   * The column's `accessorKey`, possibly a dotted path ("address.city"); undefined for `accessorFn` columns.
   * Write the value here, not to `columnId`: TanStack turns "address.city" into the id "address_city", and a column
   * with its own `id` is not named after a field at all. `applyCellEdit(row, edit)` does this for you.
   */
  field?: string;
  oldValue: unknown;
  newValue: unknown;
  row: T;
  source: EditSource;
  /** Edits made together (a ranged paste or fill) share a group and undo as one step. */
  group?: number;
}

type AnyRow<T extends RowData> = Row<GridFeatures, T>;
type AnyCol<T extends RowData> = Column<GridFeatures, T, unknown>;

const isSynthetic = (id: string) => id.startsWith("__");
const same = (a: CellRef | null, b: CellRef | null) => !!a && !!b && a.rowId === b.rowId && a.colId === b.colId;

export interface Interaction<T extends RowData> {
  gridId: string;
  focus: CellRef | null;
  editing: { ref: CellRef; initial?: string } | null;
  setFocus(ref: CellRef | null): void;
  canEdit(ref: CellRef): boolean;
  startEdit(ref: CellRef, initial?: string): void;
  stopEdit(cancel?: boolean): void;
  commit(ref: CellRef, value: unknown, source?: EditSource, group?: number): boolean;
  /** Commit the open editor then move focus. */
  commitAndMove(ref: CellRef, value: unknown, dr: number, dc: number): void;
  undo(): void;
  redo(): void;
  onKeyDown(e: KeyboardEvent<HTMLElement>): void;
  cellDomId(ref: CellRef): string;
  rootRef: React.RefObject<HTMLDivElement | null>;
  flash: boolean;
  tooltips: boolean;
  rangeEnabled: boolean;
  /** The selected block (rows of cell refs), or null when fewer than two cells are selected. */
  getRangeCells(): CellRef[][] | null;
  /** Range outline flags for a cell (undefined when it is not part of the range / fill preview). */
  rangeInfo(ref: CellRef): { inRange: boolean; multi: boolean; top: boolean; bottom: boolean; left: boolean; right: boolean; handle: boolean; preview: boolean } | undefined;
  pointerDown(ref: CellRef, e: ReactMouseEvent): void;
  startFill(): void;
  onGridMouseMove(e: ReactMouseEvent): void;
  _t?: T;
}

export function useGridInteraction<T extends RowData>(opts: {
  table: { getRow(id: string): AnyRow<T>; getVisibleLeafColumns(): AnyCol<T>[]; getColumn(id: string): AnyCol<T> | undefined; options: { enableRowSelection?: unknown } };
  rows: AnyRow<T>[];
  /** Rows keyboard navigation walks: pinned top + scrolling rows + pinned bottom. Defaults to `rows`. */
  navRows?: AnyRow<T>[];
  virtualizer: Virtualizer<HTMLDivElement, Element>;
  gridId: string;
  onCellEdit?: (e: CellEditEvent<T>) => void;
  flash?: boolean;
  tooltips?: boolean;
  rtl?: boolean;
  /** Scroll a column into view (needed when columns are virtualized and the cell is not in the DOM). */
  scrollToColumn?: (colId: string) => void;
  /** Drag / Shift+arrow to select a block of cells; ranged copy, paste, delete and fill handle. */
  rangeSelection?: boolean;
}): Interaction<T> {
  const { table, rows, virtualizer, gridId, onCellEdit, flash = false, tooltips = false, rtl = false, scrollToColumn, rangeSelection = false } = opts;
  const [focus, setFocusRaw] = useState<CellRef | null>(null);
  const [range, setRange] = useState<{ anchor: CellRef; head: CellRef } | null>(null);
  const [fillTo, setFillTo] = useState<CellRef | null>(null);
  const dragRef = useRef<null | "select" | "fill">(null);
  const groupSeq = useRef(0);
  /** Moving focus drops any multi-cell range. */
  const setFocus = useCallback((ref: CellRef | null) => { setFocusRaw(ref); setRange(null); }, []);
  const [editing, setEditing] = useState<{ ref: CellRef; initial?: string } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const history = useRef<{ undo: CellEditEvent<T>[]; redo: CellEditEvent<T>[] }>({ undo: [], redo: [] });

  const live = useRef({ rows, navRows: opts.navRows ?? rows, table, onCellEdit });
  live.current = { rows, navRows: opts.navRows ?? rows, table, onCellEdit };

  const navCols = () => live.current.table.getVisibleLeafColumns().filter((c) => !isSynthetic(c.id));
  const cellDomId = useCallback(
    (ref: CellRef) => `${gridId}-${ref.rowId}-${ref.colId}`.replace(/[^a-zA-Z0-9_-]/g, "_"),
    [gridId],
  );

  const canEdit = useCallback((ref: CellRef) => {
    try {
      const row = live.current.table.getRow(ref.rowId);
      const col = live.current.table.getColumn(ref.colId);
      if (!row || !col || row.getIsGrouped()) return false;
      const e = getMeta(col.columnDef).editable;
      return typeof e === "function" ? !!e(row.original) : !!e;
    } catch { return false; }
  }, []);

  const stopEdit = useCallback(() => {
    setEditing(null);
    rootRef.current?.focus({ preventScroll: true });
  }, []);

  const startEdit = useCallback((ref: CellRef, initial?: string) => {
    if (!canEdit(ref)) return;
    setFocus(ref);
    setEditing({ ref, initial });
  }, [canEdit]);

  const emit = (ev: CellEditEvent<T>) => live.current.onCellEdit?.(ev);

  const commit = useCallback((ref: CellRef, value: unknown, source: EditSource = "edit", group?: number) => {
    const row = live.current.table.getRow(ref.rowId);
    const oldValue = (row as unknown as { getValue(id: string): unknown }).getValue(ref.colId);
    if (Object.is(oldValue, value)) return false;
    const accessorKey = (live.current.table.getColumn(ref.colId)?.columnDef as { accessorKey?: unknown } | undefined)?.accessorKey;
    const field = typeof accessorKey === "string" || typeof accessorKey === "number" ? String(accessorKey) : undefined;
    const ev: CellEditEvent<T> = { rowId: ref.rowId, columnId: ref.colId, field, oldValue, newValue: value, row: row.original, source, group };
    history.current.undo.push(ev);
    history.current.redo = [];
    emit(ev);
    return true;
  }, []);

  const target = useCallback((from: CellRef | null, dr: number, dc: number): CellRef | null => {
    const rs = live.current.navRows;
    const cols = navCols();
    if (!rs.length || !cols.length) return null;
    // nothing focused yet: the first key press lands on the first cell
    if (!from) return { rowId: rs[0]!.id, colId: cols[0]!.id };
    let r = rs.findIndex((x) => x.id === from.rowId);
    let c = cols.findIndex((x) => x.id === from.colId);
    if (r < 0) r = 0;
    if (c < 0) c = 0;
    // merged cells: step past the whole span going down/right, then land on the anchor of whatever we hit
    const cellAt = (ri: number, ci: number) => live.current.table.getRow(rs[ri]!.id)?.getAllCells().find((x) => x.column.id === cols[ci]!.id);
    const here = cellAt(r, c);
    if (dr > 0 && here) r += Math.max(1, here.getRowSpan()) - 1;
    if (dc > 0 && here) c += Math.max(1, here.getColSpan()) - 1;
    r = Math.min(rs.length - 1, Math.max(0, r + dr));
    c = Math.min(cols.length - 1, Math.max(0, c + dc));
    for (let guard = 0; guard < 1000; guard++) {
      const t = cellAt(r, c);
      if (!t) break;
      if (t.getRowSpan() === 0 && r > 0) r--;
      else if (t.getColSpan() === 0 && c > 0) c--;
      else break;
    }
    return { rowId: rs[r]!.id, colId: cols[c]!.id };
  }, []);
  const move = useCallback((from: CellRef | null, dr: number, dc: number) => {
    const t = target(from, dr, dc);
    if (t) setFocus(t);
  }, [target, setFocus]);

  const commitAndMove = useCallback((ref: CellRef, value: unknown, dr: number, dc: number) => {
    commit(ref, value);
    setEditing(null);
    rootRef.current?.focus({ preventScroll: true });
    move(ref, dr, dc);
  }, [commit, move]);

  const replay = (from: "undo" | "redo") => {
    const h = history.current;
    const list = from === "undo" ? h.undo : h.redo;
    const first = list.pop();
    if (!first) return;
    const batch = [first];
    while (first.group !== undefined && list.at(-1)?.group === first.group) batch.push(list.pop()!); // a paste / fill undoes as one step
    for (const ev of batch) {
      (from === "undo" ? h.redo : h.undo).push(ev);
      // undo applies the old value; redo re-applies the original edit
      emit(from === "undo" ? { ...ev, oldValue: ev.newValue, newValue: ev.oldValue, source: from } : { ...ev, source: from });
    }
  };
  const undo = useCallback(() => replay("undo"), []); // eslint-disable-line react-hooks/exhaustive-deps
  const redo = useCallback(() => replay("redo"), []); // eslint-disable-line react-hooks/exhaustive-deps

  const cellText = (ref: CellRef) => {
    const v = (live.current.table.getRow(ref.rowId) as unknown as { getValue(id: string): unknown }).getValue(ref.colId);
    return v == null ? "" : v instanceof Date ? formatDateText(v) : String(v);
  };

  const paste = async (ref: CellRef) => {
    if (!canEdit(ref) || !navigator.clipboard?.readText) return;
    const text = await navigator.clipboard.readText();
    const col = live.current.table.getColumn(ref.colId)!;
    const meta = getMeta(col.columnDef);
    const row = live.current.table.getRow(ref.rowId);
    let value: unknown = text;
    if (meta.editor === "number") value = text.trim() === "" ? null : Number(text);
    if (meta.editor === "checkbox") value = /^(true|1|yes)$/i.test(text.trim());
    if (meta.validate?.(value, row.original)) return;
    commit(ref, value, "paste");
  };

  const groupRow = (rowId: string) => {
    const r = live.current.table.getRow(rowId);
    return r?.getIsGrouped() ? r : null;
  };
  /** Group rows, tree parents and master rows can open/close with the arrow keys. */
  const expandable = (rowId: string) => {
    const r = live.current.table.getRow(rowId);
    return r && (r.getIsGrouped() || r.getCanExpand()) ? r : null;
  };

  const visCols = live.current.table.getVisibleLeafColumns();
  const eff = range ?? (rangeSelection && focus ? { anchor: focus, head: focus } : null);
  const { rowIndex, colIndex } = useMemo(() => {
    if (!eff) return { rowIndex: null, colIndex: null };
    return {
      rowIndex: new Map(live.current.navRows.map((r, i) => [r.id, i])),
      colIndex: new Map(navCols().map((c, i) => [c.id, i])),
    };
  }, [!!eff, live.current.navRows, visCols]); // eslint-disable-line react-hooks/exhaustive-deps

  const rectFor = (a: CellRef, h: CellRef): Rect | null => {
    const ar = rowIndex?.get(a.rowId), hr = rowIndex?.get(h.rowId), ac = colIndex?.get(a.colId), hc = colIndex?.get(h.colId);
    return ar === undefined || hr === undefined || ac === undefined || hc === undefined ? null : rectOf(ar, ac, hr, hc);
  };
  const rect = eff && rangeSelection ? rectFor(eff.anchor, eff.head) : null;
  const fillPlan = rect && fillTo && rowIndex && colIndex && rowIndex.has(fillTo.rowId) && colIndex.has(fillTo.colId)
    ? fillRect(rect, rowIndex.get(fillTo.rowId)!, colIndex.get(fillTo.colId)!)
    : null;

  const rangeInfo: Interaction<T>["rangeInfo"] = (ref) => {
    if (!rect || !rowIndex || !colIndex) return undefined;
    const ri = rowIndex.get(ref.rowId), ci = colIndex.get(ref.colId);
    if (ri === undefined || ci === undefined) return undefined;
    const multi = rect.r0 !== rect.r1 || rect.c0 !== rect.c1;
    const inRange = ri >= rect.r0 && ri <= rect.r1 && ci >= rect.c0 && ci <= rect.c1;
    const f = fillPlan?.full;
    const preview = !!f && !inRange && ri >= f.r0 && ri <= f.r1 && ci >= f.c0 && ci <= f.c1;
    if (!inRange && !preview) return undefined;
    return { inRange, multi, top: ri === rect.r0, bottom: ri === rect.r1, left: ci === rect.c0, right: ci === rect.c1, handle: !fillPlan && ri === rect.r1 && ci === rect.c1, preview };
  };

  const cellsOf = (r: Rect) => {
    const rs = live.current.navRows, cols = navCols();
    const out: CellRef[][] = [];
    for (let i = r.r0; i <= r.r1; i++) {
      const row: CellRef[] = [];
      for (let j = r.c0; j <= r.c1; j++) if (rs[i] && cols[j]) row.push({ rowId: rs[i]!.id, colId: cols[j]!.id });
      out.push(row);
    }
    return out;
  };
  const rawValue = (ref: CellRef) => (live.current.table.getRow(ref.rowId) as unknown as { getValue(id: string): unknown }).getValue(ref.colId);

  /** Convert clipboard text to the column's value type; undefined when it fails validation. */
  const coerce = (ref: CellRef, text: string): { ok: boolean; value: unknown } => {
    const col = live.current.table.getColumn(ref.colId)!;
    const meta = getMeta(col.columnDef);
    const row = live.current.table.getRow(ref.rowId);
    let value: unknown = text;
    if (meta.editor === "number") value = text.trim() === "" ? null : Number(text);
    if (meta.editor === "checkbox") value = /^(true|1|yes)$/i.test(text.trim());
    return { ok: !meta.validate?.(value, row.original), value };
  };

  const applyMatrix = (cells: CellRef[][], values: (r: number, c: number) => unknown, source: EditSource) => {
    const group = ++groupSeq.current;
    for (let i = 0; i < cells.length; i++) for (let j = 0; j < cells[i]!.length; j++) {
      const ref = cells[i]![j]!;
      if (!canEdit(ref)) continue;
      const v = values(i, j);
      if (typeof v === "string" && source === "paste") {
        const c = coerce(ref, v);
        if (c.ok) commit(ref, c.value, source, group);
      } else commit(ref, v, source, group);
    }
  };

  const copyRange = () => {
    if (!rect) return false;
    const matrix = cellsOf(rect).map((row) => row.map(cellText));
    void navigator.clipboard?.writeText(toTsv(matrix));
    return true;
  };
  const pasteRange = async () => {
    if (!rect || !navigator.clipboard?.readText) return;
    const text = await navigator.clipboard.readText();
    const m = parseTsv(text);
    const multi = rect.r0 !== rect.r1 || rect.c0 !== rect.c1;
    const rs = live.current.navRows, cols = navCols();
    if (m.length === 1 && m[0]!.length === 1 && multi) { // one value over a selected block: fill the block
      applyMatrix(cellsOf(rect), () => m[0]![0]!, "paste");
      return;
    }
    const to: Rect = { r0: rect.r0, c0: rect.c0, r1: Math.min(rs.length - 1, rect.r0 + m.length - 1), c1: Math.min(cols.length - 1, rect.c0 + Math.max(...m.map((r) => r.length)) - 1) };
    applyMatrix(cellsOf(to), (i, j) => m[i]?.[j] ?? "", "paste");
    setRange({ anchor: { rowId: rs[to.r0]!.id, colId: cols[to.c0]!.id }, head: { rowId: rs[to.r1]!.id, colId: cols[to.c1]!.id } });
  };
  const clearRange = () => {
    if (!rect) return false;
    const group = ++groupSeq.current;
    for (const row of cellsOf(rect)) for (const ref of row) {
      if (canEdit(ref)) commit(ref, getMeta(live.current.table.getColumn(ref.colId)!.columnDef).editor === "number" ? null : "", "edit", group);
    }
    return true;
  };

  const applyFill = () => {
    if (!rect || !fillPlan) return;
    const group = ++groupSeq.current;
    const { full, dir } = fillPlan;
    const src = cellsOf(rect);
    if (dir === "down" || dir === "up") {
      for (let j = 0; j < src[0]!.length; j++) {
        const lane = src.map((row) => rawValue(row[j]!));
        const count = dir === "down" ? full.r1 - rect.r1 : rect.r0 - full.r0;
        const vals = fillValues(lane, count, dir === "up");
        const targets = cellsOf({ r0: full.r0, r1: full.r1, c0: rect.c0 + j, c1: rect.c0 + j }).map((r) => r[0]!);
        const ordered = dir === "down" ? targets.slice(rect.r1 - full.r0 + 1) : targets.slice(0, count).reverse();
        ordered.forEach((ref, i) => { if (canEdit(ref)) commit(ref, vals[i], "fill", group); });
      }
    } else {
      for (let i = 0; i < src.length; i++) {
        const lane = src[i]!.map(rawValue);
        const count = dir === "right" ? full.c1 - rect.c1 : rect.c0 - full.c0;
        const vals = fillValues(lane, count, dir === "left");
        const targets = cellsOf({ r0: rect.r0 + i, r1: rect.r0 + i, c0: full.c0, c1: full.c1 })[0]!;
        const ordered = dir === "right" ? targets.slice(rect.c1 - full.c0 + 1) : targets.slice(0, count).reverse();
        ordered.forEach((ref, k) => { if (canEdit(ref)) commit(ref, vals[k], "fill", group); });
      }
    }
    const rs = live.current.navRows, cols = navCols();
    setRange({ anchor: { rowId: rs[full.r0]!.id, colId: cols[full.c0]!.id }, head: { rowId: rs[full.r1]!.id, colId: cols[full.c1]!.id } });
  };
  const fillRef = useRef(applyFill);
  fillRef.current = applyFill;

  useEffect(() => {
    if (!rangeSelection) return;
    const up = () => {
      if (dragRef.current === "fill") fillRef.current();
      dragRef.current = null;
      setFillTo(null);
    };
    document.addEventListener("mouseup", up);
    return () => document.removeEventListener("mouseup", up);
  }, [rangeSelection]);

  const pointerDown: Interaction<T>["pointerDown"] = (ref, e) => {
    if (isSynthetic(ref.colId)) return;
    if (!rangeSelection) { setFocus(ref); return; }
    if ((e.target as HTMLElement).closest("input,select,textarea,button,.tenag__fill")) return;
    if (e.button !== 0) { if (!rect || !rowIndex) setFocus(ref); return; } // right-click keeps an existing range
    if (e.shiftKey && focus) { setRange({ anchor: range?.anchor ?? focus, head: ref }); return; }
    setFocus(ref);
    setRange({ anchor: ref, head: ref });
    dragRef.current = "select";
  };
  const startFill = () => { dragRef.current = "fill"; };
  const onGridMouseMove: Interaction<T>["onGridMouseMove"] = (e) => {
    if (!dragRef.current) return;
    if (e.buttons !== 1) { dragRef.current = null; setFillTo(null); return; }
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-cid]");
    const rowId = el?.dataset.rid, colId = el?.dataset.cid;
    if (!rowId || !colId || isSynthetic(colId)) return;
    if (dragRef.current === "select") setRange((r) => (r ? { ...r, head: { rowId, colId } } : r));
    else setFillTo({ rowId, colId });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.target !== e.currentTarget) return; // editors / inputs handle their own keys
    const mod = e.ctrlKey || e.metaKey;
    const rs = live.current.navRows;
    const cols = navCols();
    const pageRows = Math.max(1, Math.floor((virtualizer.scrollElement?.clientHeight ?? 400) / 40) - 1);
    const stop = () => { e.preventDefault(); e.stopPropagation(); };

    if (rangeSelection && focus) {
      const ext: Record<string, [number, number]> = { ArrowDown: [1, 0], ArrowUp: [-1, 0], ArrowRight: [0, rtl ? -1 : 1], ArrowLeft: [0, rtl ? 1 : -1], PageDown: [pageRows, 0], PageUp: [-pageRows, 0] };
      if (e.shiftKey && ext[e.key]) {
        stop();
        const head = target(range?.head ?? focus, ext[e.key]![0], ext[e.key]![1]);
        if (head) setRange({ anchor: range?.anchor ?? focus, head });
        return;
      }
      if (e.key === "Escape" && range) { stop(); setRange(null); return; }
      if (mod && e.key.toLowerCase() === "a" && rs.length && cols.length) {
        stop();
        setRange({ anchor: { rowId: rs[0]!.id, colId: cols[0]!.id }, head: { rowId: rs[rs.length - 1]!.id, colId: cols[cols.length - 1]!.id } });
        return;
      }
      const multi = !!rect && (rect.r0 !== rect.r1 || rect.c0 !== rect.c1);
      if (multi && mod && e.key.toLowerCase() === "c") { stop(); copyRange(); return; }
      if (mod && e.key.toLowerCase() === "v" && rect) { stop(); void pasteRange(); return; }
      if (multi && (e.key === "Delete" || e.key === "Backspace")) { stop(); clearRange(); return; }
    }

    switch (e.key) {
      case "ArrowDown": stop(); move(focus, 1, 0); return;
      case "ArrowUp": stop(); move(focus, -1, 0); return;
      case "ArrowRight": { const g = focus && expandable(focus.rowId); if (g && !g.getIsExpanded()) { stop(); g.toggleExpanded(true); return; } stop(); move(focus, 0, rtl ? -1 : 1); return; }
      case "ArrowLeft": { const g = focus && expandable(focus.rowId); if (g && g.getIsExpanded()) { stop(); g.toggleExpanded(false); return; } stop(); move(focus, 0, rtl ? 1 : -1); return; }
      case "PageDown": stop(); move(focus, pageRows, 0); return;
      case "PageUp": stop(); move(focus, -pageRows, 0); return;
      case "Home": stop(); mod ? setFocus(rs[0] && cols[0] ? { rowId: rs[0].id, colId: cols[0].id } : null) : move(focus, 0, -cols.length); return;
      case "End": stop(); mod ? setFocus(rs.length && cols.length ? { rowId: rs[rs.length - 1]!.id, colId: cols[cols.length - 1]!.id } : null) : move(focus, 0, cols.length); return;
      case "Enter":
      case "F2": { const g = focus && groupRow(focus.rowId); if (g) { stop(); g.toggleExpanded(); return; } } if (focus && canEdit(focus)) { stop(); startEdit(focus); } return;
      case "Tab": {
        if (!focus) { stop(); move(null, 0, 0); return; }
        const r = rs.findIndex((x) => x.id === focus.rowId);
        const c = cols.findIndex((x) => x.id === focus.colId);
        const dir = e.shiftKey ? -1 : 1;
        const nc = c + dir;
        if (nc >= 0 && nc < cols.length) { stop(); move(focus, 0, dir); return; }
        const nr = r + dir;
        if (nr >= 0 && nr < rs.length) { stop(); setFocus({ rowId: rs[nr]!.id, colId: cols[dir === 1 ? 0 : cols.length - 1]!.id }); }
        return; // at the very edge: let focus leave the grid
      }
      case " ":
        if (focus && live.current.table.options.enableRowSelection) {
          stop();
          (live.current.table.getRow(focus.rowId) as unknown as { toggleSelected(): void }).toggleSelected();
        }
        return;
      case "Delete":
      case "Backspace":
        if (focus && canEdit(focus)) { stop(); commit(focus, getMeta(live.current.table.getColumn(focus.colId)!.columnDef).editor === "number" ? null : ""); }
        return;
    }
    if (mod && focus) {
      const k = e.key.toLowerCase();
      if (k === "c") { stop(); void navigator.clipboard?.writeText(cellText(focus)); return; }
      if (k === "v") { stop(); void paste(focus); return; }
      if (k === "z") { stop(); e.shiftKey ? redo() : undo(); return; }
      if (k === "y") { stop(); redo(); return; }
    }
    if (focus && !mod && !e.altKey && e.key.length === 1 && canEdit(focus)) { stop(); startEdit(focus, e.key); }
  };

  // keep the focused cell visible (virtual rows may not be mounted yet)
  useEffect(() => {
    if (!focus) return;
    const idx = live.current.rows.findIndex((r) => r.id === focus.rowId);
    if (idx >= 0) virtualizer.scrollToIndex(idx, { align: "auto" });
    scrollToColumn?.(focus.colId);
    const raf = requestAnimationFrame(() =>
      document.getElementById(cellDomId(focus))?.scrollIntoView?.({ block: "nearest", inline: "nearest" }));
    return () => cancelAnimationFrame(raf);
  }, [focus?.rowId, focus?.colId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!range) return;
    const idx = live.current.rows.findIndex((r) => r.id === range.head.rowId);
    if (idx >= 0) virtualizer.scrollToIndex(idx, { align: "auto" });
    scrollToColumn?.(range.head.colId);
  }, [range?.head.rowId, range?.head.colId]); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    gridId, focus, editing, setFocus, canEdit, startEdit, stopEdit, commit, commitAndMove, undo, redo,
    onKeyDown, cellDomId, rootRef, flash, tooltips, rangeEnabled: rangeSelection, getRangeCells: () => (rect && (rect.r0 !== rect.r1 || rect.c0 !== rect.c1) ? cellsOf(rect) : null), rangeInfo, pointerDown, startFill, onGridMouseMove,
  };
}

export { same as sameCell };
