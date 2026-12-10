"use client";

import { useCallback, useEffect, useId, useImperativeHandle, useMemo, useRef, useState, type Ref } from "react";
import { functionalUpdate, useTable, type RowData, type Updater } from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import { gridFeatures } from "./features";
import { measureColumns } from "./autoSize";
import { SELECT_COLUMN_ID, createSelectColumn } from "./selection";
import { DRAG_COLUMN_ID, createDragColumn } from "./rowDrag";
import { withFilterFns } from "./columnFilter";
import { defaultLocale } from "./locale";
import { useGridInteraction } from "./interaction";
import { buildCsv, downloadCsv, exportMatrix } from "./csv";
import { buildXlsx, downloadXlsx } from "./xlsx";
import { collectLeaves, computeFlexSizes } from "./flex";
import { evalGroup, isActive, valueGetters } from "./advanced";
import { buildPivot } from "./pivot";
import { useRowTransitions } from "./useRowTransitions";
import { spanRangeExtractor } from "./spans";
import { useElementSize } from "./useElementSize";
import { scrollLeftToReveal, useColumnWindow } from "./colWindow";
import type { DataGridProps, GridApi, GridColumnDef, GridState } from "./types";

const EMPTY: string[] = [];

export type GridTable<T extends RowData> = ReturnType<typeof useGrid<T>>["table"];
export type GridRow<T extends RowData> = GridTable<T>["getRowModel"] extends () => { rows: (infer R)[] } ? R : never;

export function useGrid<T extends RowData>(props: DataGridProps<T>, apiRef?: Ref<GridApi>) {
  const {
    data: propData, columns: propColumns, getRowId: propGetRowId, selection, pinnedStart = EMPTY, pinnedEnd = EMPTY, hiddenColumns = EMPTY, pinnedTopRows = EMPTY, pinnedBottomRows = EMPTY, rowDrag, autoRowHeight, virtualizeColumns = "auto", printLayout, fullWidthRows, groupBy, animate = true, rangeSelection, pivot, onVisibleRowsChange, getSubRows, masterDetail, defaultExpanded, externalFilter, pagination, onCellEdit, flashChanges, cellTooltips, onEndReached, endReachedThreshold = 10, initialState: restore, csvExport, excelExport, dir = "ltr", serverSide, rowCount, filterable, quickFilter, locale: localeProp,
    state: controlled, onStateChange, overscan = 8, rowHeight = 44, height = 480,
  } = props;

  // pivot: the grid shows pivoted rows/columns derived from the raw ones
  const pivoted = useMemo(() => (pivot ? buildPivot(propData, propColumns, pivot) : null), [pivot, propData, propColumns]);
  const rawData = (pivoted ? pivoted.data : propData) as T[];
  const userColumns = (pivoted ? pivoted.columns : propColumns) as GridColumnDef<T>[];
  const getRowId = pivoted ? ((r: T) => (r as unknown as { __pivotKey: string }).__pivotKey) : propGetRowId;

  const initial = useRef<GridState>({
    sorting: [],
    columnPinning: { start: [...(rowDrag ? [DRAG_COLUMN_ID] : []), ...(selection ? [SELECT_COLUMN_ID] : []), ...pinnedStart], end: pinnedEnd },
    columnSizing: {},
    columnVisibility: Object.fromEntries(hiddenColumns.map((id) => [id, false])),
    columnOrder: [],
    rowSelection: {},
    rowPinning: { top: pinnedTopRows, bottom: pinnedBottomRows },
    columnFilters: [],
    globalFilter: "",
    pagination: { pageIndex: 0, pageSize: typeof pagination === "object" ? (pagination.pageSize ?? 25) : 25 },
    grouping: groupBy ?? [],
    expanded: defaultExpanded ? true : {},
    advancedFilter: null,
  });
  const [internal, setInternal] = useState<GridState>(initial.current);
  const state: GridState = { ...internal, ...controlled };

  // Keep a live ref so slice updaters always see the newest merged state.
  const stateRef = useRef(state);
  stateRef.current = state;

  const commit = useCallback(
    (patch: Partial<GridState>) => {
      const next = { ...stateRef.current, ...patch };
      stateRef.current = next;
      setInternal((prev) => ({ ...prev, ...patch }));
      onStateChange?.(next);
    },
    [onStateChange],
  );

  const slice = <K extends keyof GridState>(key: K) => (u: Updater<GridState[K]>) =>
    commit({ [key]: functionalUpdate(u, stateRef.current[key]) } as Partial<GridState>);

  const locale = useMemo(() => ({ ...defaultLocale, ...localeProp }), [localeProp]);
  const adv = state.advancedFilter;
  const getters = useMemo(() => valueGetters(userColumns), [userColumns]);
  const data = useMemo(() => {
    let d = externalFilter ? rawData.filter(externalFilter) : rawData;
    if (!serverSide && isActive(adv)) {
      d = d.filter((row, i) => evalGroup(adv, (id) => getters.get(id)?.get(row, i), (id) => getters.get(id)?.type ?? "text"));
    }
    return d;
  }, [rawData, externalFilter, adv, getters, serverSide]);

  const columns = useMemo(
    () => [
      ...(rowDrag ? [createDragColumn<T>()] : []),
      ...(selection ? [createSelectColumn<T>(selection === "multiple")] : []),
      ...withFilterFns<T>(userColumns),
    ],
    [selection, rowDrag, userColumns],
  );

  const scrollRef = useRef<HTMLDivElement>(null);
  const viewport = useElementSize(scrollRef);

  // flex columns: derived sizes, never stored in state (only user resizes are)
  const flexLeaves = useMemo(() => collectLeaves(columns), [columns]);
  const hasFlex = flexLeaves.some((c) => c.flex);
  const flexSizes = useMemo(() => {
    if (!hasFlex) return undefined;
    const visible = flexLeaves.filter((c) => state.columnVisibility[c.id] !== false);
    return computeFlexSizes(viewport.width, visible, state.columnSizing);
  }, [hasFlex, flexLeaves, viewport.width, state.columnVisibility, state.columnSizing]);

  // The drag handle and checkbox columns always lead the start edge, also when `rowDrag` / `selection` are switched on
  // after mount or `state.columnPinning` is controlled without them; stored pinning only holds the user's own columns.
  const columnPinning = useMemo(() => {
    const synthetic = [...(rowDrag ? [DRAG_COLUMN_ID] : []), ...(selection ? [SELECT_COLUMN_ID] : [])];
    const own = (state.columnPinning.start ?? []).filter((id) => id !== DRAG_COLUMN_ID && id !== SELECT_COLUMN_ID);
    return { ...state.columnPinning, start: [...synthetic, ...own] };
  }, [rowDrag, selection, state.columnPinning]);
  const tableState = { ...state, columnPinning, ...(flexSizes ? { columnSizing: { ...flexSizes, ...state.columnSizing } } : null) };

  // a selection the user can no longer see or change must not linger in state, getSelectedRowIds() or exports
  const selectionMode = selection ?? null;
  const prevSelectionMode = useRef(selectionMode);
  useEffect(() => {
    if (prevSelectionMode.current === selectionMode) return;
    prevSelectionMode.current = selectionMode;
    const selected = Object.values(stateRef.current.rowSelection).filter(Boolean).length;
    if ((!selectionMode && selected > 0) || (selectionMode === "single" && selected > 1)) commit({ rowSelection: {} });
  }, [selectionMode, commit]);

  const table = useTable({
    features: gridFeatures,
    columns,
    data,
    getRowId,
    columnResizeMode: "onChange",
    columnResizeDirection: dir,
    sortDescFirst: false, // AG Grid behaviour: first click is always ascending
    state: tableState,
    onSortingChange: slice("sorting"),
    onColumnPinningChange: slice("columnPinning"),
    onColumnSizingChange: slice("columnSizing"),
    onColumnVisibilityChange: slice("columnVisibility"),
    onColumnOrderChange: slice("columnOrder"),
    onRowSelectionChange: slice("rowSelection"),
    onRowPinningChange: slice("rowPinning"),
    onColumnFiltersChange: slice("columnFilters"),
    onGlobalFilterChange: slice("globalFilter"),
    onPaginationChange: slice("pagination"),
    onGroupingChange: slice("grouping"),
    onExpandedChange: slice("expanded"),
    groupedColumnMode: false,
    autoResetExpanded: false,
    manualGrouping: !!serverSide,
    getSubRows: getSubRows as never,
    getRowCanExpand: masterDetail ? ((row: { original: unknown }) => masterDetail.canExpand?.(row.original as never) ?? true) as never : undefined,
    enableColumnFilters: !!filterable,
    enableGlobalFilter: !!quickFilter,
    globalFilterFn: "includesString",
    manualFiltering: !!serverSide,
    manualSorting: !!serverSide,
    manualPagination: !!serverSide || !pagination,
    rowCount: serverSide ? rowCount : undefined,
    enableRowSelection: !!selection,
    enableMultiRowSelection: selection === "multiple",
  });

  const centerRows = table.getCenterRows();
  // master/detail: an expanded row is followed by one extra virtual item that holds its detail panel
  const detailHeight = masterDetail?.height ?? 200;
  const detailKey = masterDetail ? state.expanded : null;
  const rows = useMemo(
    () => (masterDetail
      ? centerRows.flatMap((r) => (r.getIsExpanded() && r.getCanExpand() ? [r, { id: `${r.id}::detail`, detailOf: r }] : [r]))
      : centerRows) as typeof centerRows,
    [centerRows, !!masterDetail, detailKey], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const sizeOf = (i: number) => {
    const row = rows[i] as unknown as { detailOf?: unknown; original: never } | undefined;
    if (row?.detailOf) return detailHeight;
    return fullWidthRows?.height && row && fullWidthRows.when(row.original) ? fullWidthRows.height : rowHeight;
  };
  // a new function here makes the virtualizer re-derive the measurements of every row (100k+) on each scroll step
  const getItemKey = useCallback((i: number) => rows[i]!.id, [rows]);
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: (i) => sizeOf(i),
    measureElement: autoRowHeight ? undefined : (el) => sizeOf(Number((el as HTMLElement).dataset.index)), // fixed rows skip DOM measuring
    // lets the first rows render on the server / before layout is measured
    initialRect: { width: 1024, height: typeof height === "number" ? height : 480 },
    getItemKey,
    rangeExtractor: spanRangeExtractor(table, centerRows),
    overscan,
  });

  useEffect(() => {
    if (fullWidthRows?.height || masterDetail) virtualizer.measure(); // row heights depend on which rows are full-width / expanded
  }, [rows]); // eslint-disable-line react-hooks/exhaustive-deps

  const { entering, ghosts } = useRowTransitions({
    enabled: animate && !printLayout && !rowDrag, dataRows: centerRows, rowHeight, fixedHeights: !autoRowHeight && !fullWidthRows && !masterDetail,
    signature: JSON.stringify([state.sorting, state.columnFilters, state.globalFilter]),
    visibleItems: () => virtualizer.getVirtualItems().flatMap((item) => (rows[item.index] ? [{ row: rows[item.index]!, start: item.start }] : [])),
  });

  const vItems = virtualizer.getVirtualItems();
  const lastVisible = vItems.at(-1)?.index ?? -1;
  const firstVisible = vItems[0]?.index ?? 0;
  const visibleCb = useRef(onVisibleRowsChange);
  visibleCb.current = onVisibleRowsChange;
  useEffect(() => {
    if (!visibleCb.current || lastVisible < 0) return;
    const t = setTimeout(() => visibleCb.current?.(firstVisible, lastVisible), 60); // let fast scrolling settle
    return () => clearTimeout(t);
  }, [firstVisible, lastVisible, rows.length]);
  const endRef = useRef(onEndReached);
  endRef.current = onEndReached;
  useEffect(() => {
    if (endRef.current && rows.length > 0 && lastVisible >= rows.length - endReachedThreshold) endRef.current();
  }, [lastVisible, rows.length, endReachedThreshold]);

  // keep `groupBy` prop in sync
  const groupKey = groupBy?.join("|");
  useEffect(() => {
    if (groupBy && groupKey !== stateRef.current.grouping.join("|")) commit({ grouping: groupBy });
  }, [groupKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // apply restored/initial state whenever a new object arrives
  useEffect(() => {
    if (restore) commit(restore);
  }, [restore]); // eslint-disable-line react-hooks/exhaustive-deps

  // column virtualization: render only the visible slice of the scrolling (center) columns
  const centerCount = table.getCenterVisibleLeafColumns().length;
  const virtualCols = !printLayout && (virtualizeColumns === true || (virtualizeColumns === "auto" && centerCount >= 30));
  const colWindow = useColumnWindow({ scrollRef, enabled: virtualCols, viewportWidth: viewport.width, startWidth: table.getStartTotalSize() });
  const scrollToColumn = (colId: string) => {
    const el = scrollRef.current;
    if (!virtualCols || !el) return;
    let x = 0;
    for (const c of table.getCenterVisibleLeafColumns()) {
      if (c.id === colId) {
        const startW = table.getStartTotalSize();
        const next = scrollLeftToReveal(startW + x, startW + x + c.getSize(), el.scrollLeft, el.clientWidth, startW, table.getEndTotalSize());
        if (next !== null) el.scrollLeft = next;
        return;
      }
      x += c.getSize();
    }
  };

  const gridId = useId();
  const interaction = useGridInteraction<T>({ table: table as never, rows: rows as never, navRows: [...table.getTopRows(), ...centerRows, ...table.getBottomRows()] as never, virtualizer, gridId, onCellEdit, flash: flashChanges, tooltips: cellTooltips, rtl: dir === "rtl", scrollToColumn, rangeSelection });

  const api: GridApi = {
      scrollToRow: (index, align = "auto") => virtualizer.scrollToIndex(index, { align }),
      getState: () => stateRef.current,
      setState: (next) => commit(next),
      resetState: () => commit(initial.current),
      getXlsx: (o) => {
        const opts = { skipRow: fullWidthRows?.when as never, ...(typeof excelExport === "object" ? excelExport : null), ...o };
        const { headers, rows: data } = exportMatrix(table as never, opts);
        return buildXlsx(opts.includeHeaders === false ? data : [headers, ...data], { sheetName: opts.sheetName, header: opts.includeHeaders !== false });
      },
      exportXlsx: (o) => {
        const opts = { ...(typeof excelExport === "object" ? excelExport : null), ...o };
        const { headers, rows: data } = exportMatrix(table as never, { skipRow: fullWidthRows?.when as never, ...opts });
        const name = opts.fileName ?? "export.xlsx";
        downloadXlsx(buildXlsx(opts.includeHeaders === false ? data : [headers, ...data], { sheetName: opts.sheetName, header: opts.includeHeaders !== false }), name.endsWith(".xlsx") ? name : `${name}.xlsx`);
      },
      expandAll: () => commit({ expanded: true }),
      collapseAll: () => commit({ expanded: {} }),
      getSelectedRowIds: () => Object.keys(stateRef.current.rowSelection).filter((k) => stateRef.current.rowSelection[k]),
      selectAll: (selected = true) => table.toggleAllRowsSelected(selected),
      getCsv: (o) => buildCsv(table as never, { skipRow: fullWidthRows?.when as never, ...(typeof csvExport === "object" ? csvExport : null), ...o }),
      exportCsv: (o) => {
        const opts = { skipRow: fullWidthRows?.when as never, ...(typeof csvExport === "object" ? csvExport : null), ...o };
        downloadCsv(buildCsv(table as never, opts), opts.fileName);
      },
      clearFilters: () => commit({ columnFilters: [], globalFilter: "" }),
      focusCell: (rowId, colId) => interaction.setFocus({ rowId, colId }),
      startEditing: (rowId, colId) => interaction.startEdit({ rowId, colId }),
      stopEditing: () => interaction.stopEdit(true),
      undo: () => interaction.undo(),
      redo: () => interaction.redo(),
      pinRow: (id, position) => table.getRow(id).pin(position),
      autoSizeColumns: (ids) => commit({ columnSizing: { ...stateRef.current.columnSizing, ...measureColumns(table, scrollRef.current, ids) } }),
  };
  useImperativeHandle(apiRef, () => api);

  return { table, rows, virtualizer, scrollRef, state, locale, interaction, api, colWindow, viewportWidth: viewport.width, sizeOf, entering, ghosts };
}
