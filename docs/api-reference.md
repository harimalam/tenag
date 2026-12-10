# API reference

Every export of `tenag-grid`, `tenag-grid/query` and `tenag-grid/theme`. `T` is your row type.

```ts
import { DataGrid, type GridColumnDef, type DataGridProps, type GridApi, type GridState, type CellEditEvent, type GridLocale, type ColumnMetaOptions } from "tenag-grid";
import { useGridQuery, useGridInfiniteQuery, useGridBlockQuery, useGridTransactions, useOptimisticCellEdit } from "tenag-grid/query";
import { ThemeProvider, createTheme, densities } from "tenag-grid/theme";
```

Also exported from `tenag-grid`: `gridFeatures`, `matchNumber`, `defaultLocale`, `buildCsv`, `csvEscape`, `buildXlsx`, `applyCellEdit`, `ResolvedGridLocale` (type), `buildPivot`, `Chart`, `buildChartData`, `useGridViews`, `useGridStatePersistence`, `serializeState`, `parseState` and the types `FilterType`, `CsvOptions`, `ChartType`, `ChartSeries`, `ChartData`, `PersistedGridState`, `SavedView`, `MenuItem`, `PivotConfig`, `TotalsOptions`, `StatusBarOptions`, `AdvGroup`, `AdvCondition`.

## `<DataGrid>` props

Required: `data: T[]`, `columns: GridColumnDef<T>[]` (TanStack column defs; `GridColumnDef<T> = ColumnDef<GridFeatures, T>`).

### Core
- `getRowId?: (row, index) => string`: stable unique id. Strongly recommended. Default: index.
- `height?: number | string`: viewport height. Needed for scrolling/virtualization.
- `rowHeight?: number`, `overscan?: number`, `striped?: boolean`, `className?`, `classNames?: { root, header, headerCell, toolbar, row, cell }`.
- `loading?: boolean`, `loadingOverlay?: ReactNode`, `emptyOverlay?: ReactNode`, `emptyMessage?: string`.
- `locale?: Partial<GridLocale>`: override any UI string (see `defaultLocale`) and `formatNumber(n)`, used for totals, group rows, the status bar, the pager and charts.
- `dir?: "ltr" | "rtl"`. `printLayout?: boolean` renders all rows (no virtualization) for printing.
- `animate?: boolean` (default true; honours prefers-reduced-motion).

### State
- `state?: Partial<GridState>` + `onStateChange?: (state: GridState) => void`: control any slice; omitted slices stay internal.
- `initialState?: Partial<GridState>`: applied whenever it changes; does not lock slices.
- `GridState` = `{ sorting, columnPinning, columnSizing, columnVisibility, columnOrder, rowSelection, rowPinning, columnFilters, globalFilter, pagination, grouping, expanded, advancedFilter? }` (TanStack state shapes).
- `pinnedStart?: string[]`, `pinnedEnd?: string[]`, `hiddenColumns?: string[]`, `pinnedTopRows?: string[]`, `pinnedBottomRows?: string[]` (initial, uncontrolled).

### Columns
- `columnChooser?: boolean`, `reorderableColumns?: boolean` (drag headers; default true, `meta.movable: false` locks one column), `columnMenu?: boolean` (⋮ menu: sort, pin, hide, auto-size).
- `virtualizeColumns?: boolean | "auto"` (auto at 30+ columns).
- Column flex: `meta.flex`, `meta.minWidth`, `meta.maxWidth`. Column groups: nested `columns` in a column def with `header`.
- Spanning (column def fields): `spanRows: true | fn`, `spanColumns: number | fn({ row })`.

### Rows
- `selection?: "single" | "multiple"` (checkbox column, Shift range).
- `rowDrag?: boolean` + `onRowReorder?: ({ fromId, toId, fromIndex, toIndex }) => void` (disabled while sorted/filtered).
- `autoRowHeight?: boolean`, `rowClass?: (row) => string | undefined`, `onRowClick?: (row, event) => void`.
- `fullWidthRows?: { when: (row) => boolean; render: (row) => ReactNode; height?: number }`.
- `getSubRows?: (row) => T[] | undefined` (tree data), `masterDetail?: { render: (row) => ReactNode; height?: number; canExpand?: (row) => boolean }`, `defaultExpanded?: boolean`.
- `groupBy?: string[]` (column ids), `groupPanel?: boolean`.

### Filtering
- `filterable?: boolean` (filter row with an operator menu per column; values are a string for the default operator or `{ op, value, value2?, join?, second? }`, type `ColumnFilterValue`; the funnel button opens a popup with the operator dropdown and an optional second condition joined by AND / OR), `quickFilter?: boolean`, `externalFilter?: (row) => boolean`, `filterDebounce?: number` (default 250 ms), `filterOperators?: boolean` (default true; `false` = plain inputs, no operator button), per-column `enableColumnFilter: false` (no filter for that column), `cellFocus?: "always" | "keyboard" | "none"` (the box around the clicked cell; `"keyboard"` shows it only while navigating by keyboard), `advancedFilter?: boolean` (nested AND/OR builder).
- Per column `meta.filterType`: "text" | "number" | "date" | "boolean" | "set".
- Number filter syntax: `42`, `>30`, `>=30`, `<5`, `<=5`, `!=7`, `10-20`.

### Paging and server data
- `pagination?: boolean | { pageSize?: number; pageSizes?: number[] }`.
- `serverSide?: boolean`, `rowCount?: number`: sorting/filtering/paging done by your API.
- `onEndReached?: () => void`, `endReachedThreshold?: number` (infinite scroll).
- `isPlaceholderRow?: (row) => boolean`, `onVisibleRowsChange?: (first, last) => void` (used by `useGridBlockQuery`).

### Editing and clipboard
- `onCellEdit?: (edit: CellEditEvent<T>) => void`. `CellEditEvent = { rowId, columnId, field?, oldValue, newValue, row, source, group? }`; `field` is the column's `accessorKey` (write the value there, or use `applyCellEdit(row, edit)`); `source` includes "edit", "fill", "paste", undo/redo. The grid never mutates `data`.
- `rangeSelection?: boolean` (drag or Shift+arrows; Ctrl+A/C/V; Delete; fill handle).
- `flashChanges?: boolean`, `cellTooltips?: boolean`.

### Output and chrome
- `csvExport?: boolean | CsvOptions`, `excelExport?: boolean | (CsvOptions & { sheetName?: string })`.
- `totals?: boolean | { scopes?: ("filtered" | "page" | "selected")[]; labelColumn?: string; values?: Record<string, unknown> }`.
- `statusBar?: boolean | { selectedTotalColumn?: string; rowCount?: number }`.
- `contextMenu?: boolean | (ctx: { rowId, columnId, value, row, defaultItems: MenuItem[], api: GridApi }) => MenuItem[] | undefined`. `MenuItem = { id, label, onSelect, disabled?, separator? }`.
- `views?: boolean | { storageKey?: string }` (saved views in localStorage).
- `pivot?: { rows: string[]; columns?: string; values: { column: string; agg?: "sum" | "avg" | "min" | "max" | "count"; label?: string }[]; totals?: boolean }`.
- `charts?: boolean` (toolbar button + "Chart this range"; bar/line/pie of selection or visible rows, max 50 rows).

`CsvOptions = { fileName?, columns?, onlySelected?, includeHeaders?, separator?, sanitizeFormulas? (default true), skipRow? }`.

## Column `meta`

```ts
meta: {
  filterType?: "text" | "number" | "date" | "boolean" | "set";
  headerTooltip?: string;
  flex?: number; minWidth?: number; maxWidth?: number;
  total?: "sum" | "avg" | "min" | "max" | "count" | ((rows: any[]) => unknown);
  totalFormat?: (value: any) => string;
  aggregation?: "sum" | "avg" | "min" | "max" | "count";   // value on group rows
  editable?: boolean | ((row: any) => boolean);
  editor?: "text" | "number" | "date" | "select" | "largeText" | "checkbox";
  options?: (string | { label: string; value: string })[];  // for editor "select" / filterType "set"
  validate?: (value: unknown, row: any) => string | null | undefined;  // return a message to reject
}
```

## Ref API (`GridApi`)

`const ref = useRef<GridApi>(null); <DataGrid ref={ref} … />`

`scrollToRow(index, align?)`, `getState()`, `setState(partial)`, `resetState()`, `getSelectedRowIds()`, `selectAll(selected?)`, `pinRow(rowId, "top" | "bottom" | false)`, `clearFilters()`, `autoSizeColumns(columnIds?)`, `getCsv(opts?)`, `exportCsv(opts?)`, `getXlsx(opts?)` (Uint8Array), `exportXlsx(opts?)`, `focusCell(rowId, columnId)`, `startEditing(rowId, columnId)`, `stopEditing()`, `undo()`, `redo()`, `expandAll()`, `collapseAll()`.

## Keyboard

Arrows, Home/End (+Ctrl), PageUp/PageDown, Tab, Enter/F2 (edit), type-to-edit, Space (select row), Delete (clear), Ctrl+C/V/Z/Y/A, Shift+arrows (range), Shift+F10 / menu key (context menu), ArrowRight/Left expand/collapse groups, tree and detail rows, Escape closes menus and dialogs.

## tenag-grid/query hooks (need QueryClientProvider)

All return `{ query, gridProps }`; spread `gridProps` into `<DataGrid>` and also pass `columns` and `getRowId`.

- `useGridQuery<T>({ queryKey, queryFn, pageSize = 25, staleTime?, enabled? })`: `queryFn({ sorting, columnFilters, globalFilter, pagination, signal }) => Promise<{ rows: T[]; rowCount: number }>`. Every state slice is part of the query key; changing sort/filter resets to page 1.
- `useGridInfiniteQuery<T>({ queryKey, queryFn, pageSize = 50, staleTime? })`: `queryFn({ sorting, columnFilters, globalFilter, offset, limit, signal })`.
- `useGridBlockQuery<T>({ queryKey, queryFn, getRowId, blockSize = 100, staleTime? })`: `queryFn({ startRow, endRow, sorting, columnFilters, globalFilter, advancedFilter, signal }) => Promise<{ rows, rowCount }>`. Skeleton rows for unloaded blocks; sort/filter changes restart from the top. No server-side grouping.
- `useGridTransactions<T>(queryKey, getRowId)`: add / update / remove rows in the cache (`RowTransaction = { add?, update?, remove?, addIndex? }`); pure helpers `applyRowTransaction`, `applyToQueryData`, `applyTransaction`, `updateCachedRow`.
- `useOptimisticCellEdit<T>({ queryKey, getRowId, mutationFn, applyEdit?, invalidate = true })`: returns an `onCellEdit` handler that writes the value at `edit.field` in the cache immediately and, if `mutationFn` rejects, restores only that cell. `applyEdit(row, edit)` is needed for `accessorFn` columns.

## Persistence hooks (from `tenag-grid`)

- `useGridStatePersistence(key, { storage?, debounce = 300 })` → `{ initialState, onStateChange, reset }`; spread into `<DataGrid>`.
- `useGridViews(key?, storage?)`: named saved views.

## Theme

CSS variables (set on `:root`, `.dark`, `[data-theme="dark"]` or any ancestor): `--tenag-color-bg`, `-surface`, `-border`, `-text`, `-text-muted`, `-primary`, `-primary-contrast`, `-row-hover`, `-row-selected`, `-row-stripe`, `-focus`, `-danger`, `-success`; `--tenag-font-family`, `--tenag-font-size`, `--tenag-radius`, `--tenag-row-height`, `--tenag-header-height`, `--tenag-cell-padding-x`, `--tenag-anim-duration`; charts `--tenag-chart-1` … `--tenag-chart-8`.
`createTheme({ colorPrimary, rowHeight, ... })` returns a style object of `--tenag-*` variables; `<ThemeProvider theme={…}>` applies it to a wrapper div. `densities` has presets.
Styles live in `@layer tenag`, so unlayered CSS wins without `!important`. With Tailwind v4 declare `@layer theme, base, tenag, components, utilities;` before importing `tailwindcss` so utilities (via `className`/`classNames`) win too; Tailwind v3 utilities always win.

## DOM and test hooks

Roles: `grid`, `row`, `columnheader`, `gridcell`, `menu`, `dialog`. Rows carry `data-rid` (row id) and cells `data-cid` (column id). CSS classes are prefixed `tenag__`.
