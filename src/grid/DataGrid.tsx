"use client";

import { forwardRef, useEffect, useMemo, useState, type ForwardedRef, type ReactElement } from "react";
import type { Column, RowData } from "@tanstack/react-table";
import type { GridFeatures } from "./features";
import { DndContext, closestCenter, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, horizontalListSortingStrategy, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { GridContext, GridLocaleContext } from "./context";
import { ColumnChooser } from "./ColumnChooser";
import { FilterRow } from "./FilterRow";
import { Pager } from "./Pager";
import { QuickFilter } from "./QuickFilter";
import { BodyRow, HeaderCell, Regions, SortableBodyRow, SortableHeaderCell, cx, windowed } from "./parts";
import { Totals, totalsModel } from "./Totals";
import { Menu, type MenuItem } from "./Menu";
import { StatusBar } from "./StatusBar";
import { AdvancedFilter } from "./AdvancedFilter";
import { GroupPanel } from "./GroupPanel";
import { ChartPanel } from "./ChartPanel";
import { isActive } from "./advanced";
import { useGridViews } from "./persist";
import { hasRowSpans } from "./spans";
import { useGrid } from "./useGrid";
import { useColumnDrag } from "./useColumnDrag";
import { slideOut } from "./motion";
import { useColumnTransitions } from "./useColumnTransitions";
import { cellMenuItems, columnMenuItems, viewsMenuItems } from "./menuItems";
import { chartInput, type ChartInput } from "./chartInput";
import type { GridRow } from "./useGrid";
import type { DataGridProps, GridApi } from "./types";

export type { DataGridProps, DataGridClassNames, GridApi, GridColumnDef, GridState, CellEditEvent } from "./types";

function DataGridInner<T extends RowData>(props: DataGridProps<T>, ref: ForwardedRef<GridApi>) {
  const {
    height = 480, striped, loading, emptyMessage, className, classNames = {},
    columnChooser, reorderableColumns = true, rowClass, onRowClick, autoRowHeight, rowDrag, onRowReorder, rowHeight = 44, fullWidthRows,
    csvExport, excelExport, views: viewsProp, advancedFilter: advancedProp, groupPanel, charts, dir, printLayout, animate = true, statusBar, contextMenu, columnMenu, loadingOverlay, emptyOverlay,
  } = props;
  const { table, rows, virtualizer, scrollRef, locale, interaction, api, colWindow, viewportWidth, sizeOf, entering, ghosts } = useGrid(props, ref);
  const { filterable, quickFilter, pagination, filterDebounce = 250 } = props;
  const showToolbar = columnChooser || quickFilter || csvExport || excelExport || viewsProp || advancedProp || charts;
  const viewStore = useGridViews(typeof viewsProp === "object" ? viewsProp.storageKey : undefined);
  const pageSizes = typeof pagination === "object" && pagination.pageSizes ? pagination.pageSizes : [10, 25, 50, 100];
  const headerGroups = table.getHeaderGroups();
  const flat = headerGroups.length === 1;
  const reorder = !!reorderableColumns && flat;

  const columnDrag = useColumnDrag(table, { dir, animate });
  const { drag, settle } = columnDrag;
  const { entering: colEnter, settling: colSettling } = useColumnTransitions(table, animate);

  const onRowDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const ids = rows.map((r) => r.id);
    onRowReorder?.({
      fromId: String(active.id), toId: String(over.id),
      fromIndex: ids.indexOf(String(active.id)), toIndex: ids.indexOf(String(over.id)),
    });
  };

  const fw = (row: GridRow<T>) =>
    fullWidthRows && fullWidthRows.when(row.original) ? { render: () => fullWidthRows.render(row.original), width: viewportWidth } : undefined;
  const rowSpanning = hasRowSpans(table);
  useEffect(() => {
    if (rowSpanning && (autoRowHeight || rowDrag))
      console.warn("[tenag] spanRows is not supported together with autoRowHeight or rowDrag; merged cells may look wrong.");
  }, [rowSpanning, autoRowHeight, rowDrag]);
  const dragBlocked = table.state.sorting.length > 0 || table.state.columnFilters.length > 0 || table.state.globalFilter || props.externalFilter ? locale.rowDragBlocked : undefined;
  const renderRow = (item: { index: number; start?: number }) => {
    const row = rows[item.index]!;
    const detailOf = (row as unknown as { detailOf?: typeof row }).detailOf;
    if (detailOf && props.masterDetail) {
      return (
        <BodyRow
          key={row.id} table={table} row={detailOf} index={item.index} rowIndexBase={bodyBase + pageOffset} start={item.start} size={sizeOf(item.index)} striped={false}
          classNames={classNames} rowSpanning={rowSpanning} extraClass="tenag__row--detail"
          fullWidth={{ render: () => props.masterDetail!.render(detailOf.original), width: viewportWidth, detail: true }}
        />
      );
    }
    const common = {
      table, row, index: item.index, rowIndexBase: bodyBase + pageOffset, start: item.start, size: sizeOf(item.index), fullWidth: fw(row), autoHeight: autoRowHeight, striped,
      classNames, shifts: drag ? columnDrag.shifts : settle ? { [settle.id]: settle.x } : undefined, draggingId: drag?.activeId, settleId: settle?.id, settleGo: settle?.go, entering: entering.has(row.id), enterDelay: entering.has(row.id) ? (item.index % 12) * 18 : undefined, colEnter, columnDragging: !!drag, placeholder: !!props.isPlaceholderRow?.(row.original), win: colWindow, rowSpanning,
      extraClass: rowClass?.(row.original),
      onClick: onRowClick ? (e: React.MouseEvent) => onRowClick(row.original, e) : undefined,
      rowRef: autoRowHeight ? virtualizer.measureElement : undefined,
    };
    return rowDrag ? <SortableBodyRow key={row.id} {...common} dragDisabledReason={dragBlocked} /> : <BodyRow key={row.id} {...common} />;
  };

  const [menu, setMenu] = useState<{ x: number; y: number; items: MenuItem[]; label: string; returnTo: HTMLElement | null } | null>(null);
  const closeMenu = () => {
    setMenu((m) => {
      (m?.returnTo ?? interaction.rootRef.current)?.focus({ preventScroll: true });
      return null;
    });
  };
  const openCellMenu = (rowId: string, columnId: string, x: number, y: number) => {
    const defaults = cellMenuItems({
      table, locale, api, rowId, columnId, excelExport: !!excelExport, csvExport: !!csvExport,
      onChartRange: charts && interaction.getRangeCells() ? openChart : undefined,
    });
    if (!defaults) return false;
    const items = typeof contextMenu === "function"
      ? contextMenu({ rowId, columnId, value: table.getRow(rowId).getValue(columnId), row: table.getRow(rowId).original, defaultItems: defaults, api }) ?? defaults
      : defaults;
    if (items.length === 0) return false;
    setMenu({ x, y, items, label: locale.contextMenu, returnTo: interaction.rootRef.current });
    return true;
  };
  const onGridContextMenu = (e: React.MouseEvent) => {
    if (!contextMenu) return;
    const cell = (e.target as HTMLElement).closest<HTMLElement>("[data-cid]");
    const rowId = cell?.dataset.rid;
    const colId = cell?.dataset.cid;
    if (!rowId || !colId || colId.startsWith("__")) return;
    if (openCellMenu(rowId, colId, e.clientX, e.clientY)) {
      e.preventDefault();
      interaction.setFocus({ rowId, colId });
    }
  };
  const onGridKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (contextMenu && e.target === e.currentTarget && (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) && interaction.focus) {
      const el = document.getElementById(interaction.cellDomId(interaction.focus));
      const r = el?.getBoundingClientRect();
      e.preventDefault();
      openCellMenu(interaction.focus.rowId, interaction.focus.colId, (r?.left ?? 0) + 8, (r?.bottom ?? 0) - 4);
      return;
    }
    interaction.onKeyDown(e);
  };
  const [chart, setChart] = useState<ChartInput | null>(null);
  const openChart = () => setChart(chartInput(table, interaction));
  const openViewsMenu = (anchor: HTMLElement) => {
    const r = anchor.getBoundingClientRect();
    setMenu({ x: r.left, y: r.bottom + 2, items: viewsMenuItems(viewStore, locale, api), label: locale.views, returnTo: anchor });
  };
  // Focus leaving the grid (a click or Tab outside) removes the cell highlight and any range, as in a spreadsheet.
  // A window blur (switching tabs) keeps it, and so does an open editor, which commits on its own blur.
  // mark which side content is scrolled under a pinned region, so its edge can show a shadow (DOM attribute, no re-render)
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    let lastX = -1;
    const apply = () => {
      const x = Math.abs(el.scrollLeft);
      const edges = [x > 0 && "start", x < el.scrollWidth - el.clientWidth - 1 && "end"].filter(Boolean).join(" ");
      if (edges) el.dataset.edge = edges; else delete el.dataset.edge;
    };
    // vertical scrolling must stay cheap: only a sideways move (or a resize) needs the edges recomputed
    const onScroll = () => {
      const x = el.scrollLeft;
      if (x === lastX) return;
      lastX = x;
      apply();
    };
    apply();
    lastX = el.scrollLeft;
    el.addEventListener("scroll", onScroll, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(apply) : undefined;
    ro?.observe(el);
    if (el.firstElementChild) ro?.observe(el.firstElementChild);
    return () => { el.removeEventListener("scroll", onScroll); ro?.disconnect(); };
  }, [scrollRef]);

  const releaseFocus = (e: React.FocusEvent<HTMLElement>) => {
    if (e.currentTarget.contains(e.relatedTarget as Node | null) || !document.hasFocus() || interaction.editing) return;
    interaction.setFocus(null);
  };
  const autoSizeColumn = (id: string) => api.autoSizeColumns([id]);
  const openColumnMenu = (column: Column<GridFeatures, T, unknown>, anchor: HTMLElement) => {
    const r = anchor.getBoundingClientRect();
    setMenu({ x: r.left, y: r.bottom + 2, items: columnMenuItems(column, locale, api), label: locale.columnMenu, returnTo: anchor });
  };

  const ghostRows = ghosts.map((g) => (
    <BodyRow
      key={`ghost-${g.key}`} table={table} row={g.row as never} index={0} start={g.start} size={rowHeight} striped={false}
      classNames={classNames} win={colWindow} rowSpanning={rowSpanning} ghost={g.slide !== undefined ? "slide" : true}
      rowRef={g.slide !== undefined ? (el) => slideOut(el, g.start, g.slide!) : undefined}
    />
  ));

  // aria-rowindex / aria-rowcount count every row of the whole grid, top to bottom: header rows, the filter row,
  // pinned top rows, body rows of all pages (rowCount on the server), pinned bottom rows and total rows
  const topRows = table.getTopRows();
  const bottomRows = table.getBottomRows();
  const totals = props.totals ? totalsModel(table, props.totals === true ? {} : props.totals) : null;
  const headerRowCount = headerGroups.length + (filterable ? 1 : 0);
  const pageOffset = pagination ? table.state.pagination.pageIndex * table.state.pagination.pageSize : 0;
  const prePaginated = pagination && !props.serverSide ? table.getPrePaginatedRowModel() : null;
  const rowPinning = table.state.rowPinning;
  // Pinned rows stay in the row model (TanStack keepPinnedRows) but are numbered with the pinned groups. A pinned row
  // can also be filtered out of the model, so subtracting topRows/bottomRows would undercount: count the model once
  // per change instead of on every render.
  const unpinnedRowCount = useMemo(() => {
    if (!prePaginated) return 0;
    const pinned = new Set([...(rowPinning.top ?? []), ...(rowPinning.bottom ?? [])]);
    return pinned.size ? prePaginated.rows.reduce((n, r) => (pinned.has(r.id) ? n : n + 1), 0) : prePaginated.rows.length;
  }, [prePaginated, rowPinning]);
  // detail panels of the page are body rows too; those on other pages are not rendered and not counted
  const detailRowsOnPage = props.masterDetail ? rows.length - table.getCenterRows().length : 0;
  const bodyRowCount = props.serverSide
    ? (props.rowCount ?? pageOffset + rows.length)
    : prePaginated ? unpinnedRowCount + detailRowsOnPage : rows.length;
  const bodyBase = headerRowCount + topRows.length;
  const footerBase = bodyBase + bodyRowCount + bottomRows.length;
  const ariaRowCount = footerBase + (totals?.scopes.length ?? 0);

  const pinnedRows = (list: GridRow<T>[], name: string, rowIndexBase: number) =>
    list.length > 0 && (
      <div className={cx("tenag__pinned", `tenag__pinned--${name}`)} role="rowgroup">
        {list.map((row, i) => (
          <BodyRow
            key={row.id} table={table} row={row} index={i} rowIndexBase={rowIndexBase} size={fullWidthRows?.height && fullWidthRows.when(row.original) ? fullWidthRows.height : rowHeight} fullWidth={fw(row)} autoHeight={autoRowHeight} striped={false}
            classNames={classNames} pinnedRow win={colWindow} extraClass={rowClass?.(row.original)}
            onClick={onRowClick ? (e) => onRowClick(row.original, e) : undefined}
          />
        ))}
      </div>
    );

  const regionGroups = {
    start: table.getStartHeaderGroups(),
    center: table.getCenterHeaderGroups(),
    end: table.getEndHeaderGroups(),
  };
  const headerRows = headerGroups.map((group, level) => (
    <div key={group.id} className="tenag__hrow" role="row" aria-rowindex={level + 1}>
      <Regions
        table={table}
        win={colWindow}
        render={(region, w) =>
          windowed(regionGroups[region][level]?.headers ?? [], (h) => h.getSize(), w, (h) =>
            reorder ? (
              <SortableHeaderCell key={h.id} table={table} header={h} className={classNames.headerCell} colEnter={colEnter.has(h.column.id)} settle={settle?.id === h.column.id ? settle : null} onMenu={columnMenu ? openColumnMenu : undefined} onAutoSize={autoSizeColumn} />
            ) : (
              <HeaderCell key={h.id} table={table} header={h} className={classNames.headerCell} colEnter={colEnter.has(h.column.id)} onMenu={columnMenu ? openColumnMenu : undefined} onAutoSize={autoSizeColumn} />
            ),
          )
        }
      />
    </div>
  ));

  return (
    <GridContext.Provider value={interaction}>
    <GridLocaleContext.Provider value={locale}>
    <div className={cx("tenag", animate && !printLayout && "tenag--animated", colSettling && "tenag--col-settle", className, classNames.root)} style={{ height: printLayout ? "auto" : height }} dir={dir} onBlur={releaseFocus}>
      {showToolbar && (
        <div className={cx("tenag__toolbar", classNames.toolbar)}>
          {quickFilter && <QuickFilter table={table} locale={locale} debounce={filterDebounce} />}
          <span className="tenag__spacer" />
          {(filterable || quickFilter) && (table.state.columnFilters.length > 0 || table.state.globalFilter || isActive(api.getState().advancedFilter)) ? (
            <button type="button" className="tenag__btn" onClick={() => { table.resetColumnFilters(true); table.setGlobalFilter(""); api.setState({ advancedFilter: null }); }}>
              {locale.clearFilters}
            </button>
          ) : null}
          {csvExport && (
            <button type="button" className="tenag__btn" onClick={() => api.exportCsv()}>
              {locale.exportCsv}
            </button>
          )}
          {charts && (
            <button type="button" className="tenag__btn" aria-haspopup="dialog" onClick={openChart}>
              {locale.chart}
            </button>
          )}
          {advancedProp && (
            <AdvancedFilter
              locale={locale}
              value={api.getState().advancedFilter ?? null}
              onChange={(g) => api.setState({ advancedFilter: g })}
              columns={table.getAllLeafColumns().filter((c) => !c.id.startsWith("__")).map((c) => ({
                id: c.id, label: typeof c.columnDef.header === "string" ? c.columnDef.header : c.id, type: (c.columnDef.meta as { filterType?: never } | undefined)?.filterType ?? "text",
              }))}
            />
          )}
          {viewsProp && (
            <button type="button" className="tenag__btn" aria-haspopup="menu" onClick={(e) => openViewsMenu(e.currentTarget)}>
              {locale.views}
            </button>
          )}
          {excelExport && (
            <button type="button" className="tenag__btn" onClick={() => api.exportXlsx()}>
              {locale.exportExcel}
            </button>
          )}
          {columnChooser && <ColumnChooser table={table} locale={locale} />}
        </div>
      )}
      {groupPanel && <GroupPanel table={table} locale={locale} />}
      {/* role=grid holds only header + rows (toolbar and pager are siblings) */}
      <div
        ref={interaction.rootRef}
        className="tenag__grid"
        role="grid"
        aria-label={props.ariaLabel}
        aria-labelledby={props.ariaLabelledBy}
        aria-rowcount={ariaRowCount}
        aria-colcount={table.getVisibleLeafColumns().length}
        tabIndex={0}
        data-cell-focus={props.cellFocus && props.cellFocus !== "always" ? props.cellFocus : undefined}
        onPointerDownCapture={props.cellFocus === "keyboard" ? (e) => { e.currentTarget.dataset.input = "pointer"; } : undefined}
        aria-activedescendant={interaction.focus ? interaction.cellDomId(interaction.focus) : undefined}
        onKeyDown={(e) => { if (props.cellFocus === "keyboard") delete e.currentTarget.dataset.input; onGridKeyDown(e); }}
        onContextMenu={onGridContextMenu}
        onMouseMove={props.rangeSelection ? interaction.onGridMouseMove : undefined}
      >
      <div ref={scrollRef} className={cx("tenag__viewport", printLayout && "tenag__viewport--print")}>
        <div style={{ width: table.getTotalSize(), minWidth: "100%" }}>
          <div className={cx("tenag__header", classNames.header)}>
            {reorder ? (
              <DndContext id={columnDrag.dndId} accessibility={columnDrag.accessibility} sensors={columnDrag.sensors} collisionDetection={closestCenter} onDragStart={columnDrag.onDragStart} onDragMove={columnDrag.onDragMove} onDragOver={columnDrag.onDragOver} onDragEnd={columnDrag.onDragEnd} onDragCancel={columnDrag.onDragCancel}>
                <SortableContext items={table.getVisibleLeafColumns().map((c) => c.id)} strategy={horizontalListSortingStrategy}>
                  {headerRows}
                </SortableContext>
              </DndContext>
            ) : (
              headerRows
            )}
            {filterable && table.getAllLeafColumns().some((c) => c.getCanFilter()) && <FilterRow operators={props.filterOperators !== false} table={table} locale={locale} debounce={filterDebounce} shifts={columnDrag.drag ? columnDrag.shifts : undefined} draggingId={columnDrag.drag?.activeId} win={colWindow} rowIndex={headerGroups.length + 1} />}
            {pinnedRows(topRows, "top", headerRowCount)}
          </div>

          {loading ? (
            <div className="tenag__loading">{loadingOverlay ?? locale.loading}</div>
          ) : rows.length === 0 ? (
            <div className="tenag__empty">{emptyOverlay ?? emptyMessage ?? locale.noRows}</div>
          ) : (
            rowDrag && !printLayout ? (
              // dnd-kit renders hidden live regions next to its children, so the context must sit OUTSIDE the rowgroup
              <DndContext id={`${columnDrag.dndId}-rows`} accessibility={columnDrag.accessibility} sensors={columnDrag.sensors} collisionDetection={closestCenter} onDragEnd={onRowDragEnd}>
                <SortableContext items={rows.map((r) => r.id)} strategy={verticalListSortingStrategy}>
                  <div className="tenag__body" role="rowgroup" style={{ height: virtualizer.getTotalSize() }}>
                    {virtualizer.getVirtualItems().map(renderRow)}
                    {ghostRows}
                  </div>
                </SortableContext>
              </DndContext>
            ) : (
              <div className="tenag__body" role="rowgroup" style={printLayout ? { position: "static" } : { height: virtualizer.getTotalSize() }}>
                {printLayout ? rows.map((_, index) => renderRow({ index })) : virtualizer.getVirtualItems().map(renderRow)}
                {!printLayout && ghostRows}
              </div>
            )
          )}
          <div className={cx(props.totals && "tenag__footer")}>
            {pinnedRows(bottomRows, "bottom", bodyBase + bodyRowCount)}
            {totals && <Totals table={table} model={totals} locale={locale} rowHeight={rowHeight} win={colWindow} rowIndexBase={footerBase} />}
          </div>
        </div>
      </div>
      </div>
      {statusBar && <StatusBar table={table} locale={locale} options={statusBar === true ? {} : statusBar} serverRowCount={props.serverSide ? props.rowCount : undefined} />}
      {pagination && <Pager table={table} locale={locale} pageSizes={pageSizes} />}
      {chart && <ChartPanel headers={chart.headers} rows={chart.rows} locale={locale} onClose={() => { setChart(null); interaction.rootRef.current?.focus({ preventScroll: true }); }} />}
      {menu && <Menu x={menu.x} y={menu.y} items={menu.items} label={menu.label} onClose={closeMenu} />}
    </div>
    </GridLocaleContext.Provider>
    </GridContext.Provider>
  );
}

/** Generic forwardRef so `T` is inferred from `data`/`columns`. */
export const DataGrid = forwardRef(DataGridInner) as <T extends RowData>(
  props: DataGridProps<T> & { ref?: ForwardedRef<GridApi> },
) => ReactElement;
