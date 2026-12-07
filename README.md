# tenag

A free (MIT), themeable data grid for React / Next.js (App Router), built on
[TanStack Table v9](https://tanstack.com/table), [TanStack Virtual](https://tanstack.com/virtual) and
[TanStack Query](https://tanstack.com/query). No license keys, no watermark, no AG Grid.

```bash
pnpm add tenag @tanstack/react-query   # react-query is only needed for `tenag/query`
```

```css
/* globals.css – works with or without Tailwind (styles live in `@layer tenag`) */
@import "tenag/styles.css";
```

```tsx
"use client";
import { DataGrid, type GridColumnDef } from "tenag";

const columns: GridColumnDef<Person>[] = [
  { accessorKey: "name", header: "Name", size: 200, meta: { editable: true } },
  { accessorKey: "age", header: "Age", size: 90, meta: { filterType: "number" } },
];

<DataGrid data={people} columns={columns} getRowId={(r) => r.id} filterable quickFilter selection="multiple" />;
```

Entry points: `tenag` (grid, client), `tenag/query` (TanStack Query hooks, client), `tenag/theme`
(token helpers, safe in Server Components), `tenag/styles.css`.

## For AI coding agents and vibe coders

If you are an AI assistant (or prompting one), point it at these files, which ship inside the package:

| File | Purpose |
|---|---|
| [`llms.txt`](llms.txt) | Short index and the key rules. Read first. |
| [`llms-full.txt`](llms-full.txt) | Complete reference: every prop, column `meta`, the ref API, query hooks, theme tokens, AG Grid migration table. |
| [`AGENTS.md`](AGENTS.md) | Setup checklist, task → prop table, pitfalls, what is *not* built. |
| [`docs/recipes.md`](docs/recipes.md) | Copy-paste examples: Next.js App Router, editing, server data, 100k rows, ERP totals, grouping, pivot, theming. |

After installing, they are in `node_modules/tenag/`. Handy prompt: *"Use the tenag data grid. Read node_modules/tenag/AGENTS.md and llms-full.txt first."*

Things agents most often get wrong: forgetting `"use client"`, `height` and `getRowId`; using AG Grid names (`rowData`, `columnDefs`); mutating `data` instead of handling `onCellEdit`; recreating `columns` on every render; importing the CSS.

## Theming

Everything is a CSS variable (`--tenag-*`). Set them in CSS, or with `ThemeProvider`:

```tsx
import { ThemeProvider, createTheme } from "tenag/theme";
<ThemeProvider theme={createTheme({ colorPrimary: "#059669", rowHeight: "36px", radius: "4px" })}>…</ThemeProvider>
```

Dark mode: add `.dark` or `data-theme="dark"` on an ancestor. Point tokens at your Tailwind theme
(`--tenag-color-primary: var(--color-indigo-600)`). Each part accepts Tailwind classes via `className` / `classNames`.

## Features

| Area | Props / API |
|---|---|
| Columns | resize, pin (`pinnedStart/End`), `columnChooser`, `reorderableColumns` (drag, moves the whole column), multi-sort (Shift+click), column groups (aligned with pinned columns), `autoSizeColumns()`, `meta.headerTooltip`, flex widths (`meta.flex/minWidth/maxWidth`), column virtualization (`virtualizeColumns`, automatic at 30+ columns), column spanning (`spanColumns`) |
| Rows | `selection="single"\|"multiple"` (Shift range), `pinnedTopRows/BottomRows`, `rowDrag` + `onRowReorder` (disabled while sorted/filtered), `autoRowHeight`, `rowClass`, `onRowClick`, `striped`, row spanning (`spanRows`), full-width rows (`fullWidthRows`), grouping (`groupBy`, `meta.aggregation`, `api.expandAll/collapseAll`) |
| Filtering | `filterable` (floating filters; `meta.filterType`: text / number / date / boolean), `quickFilter`, `externalFilter`; number syntax `>30`, `<=5`, `10-20` |
| Paging | `pagination` (client), `serverSide` + `rowCount` |
| Editing | `meta.editable`, `meta.editor` (text, number, date, select, largeText, checkbox), `meta.validate`, `onCellEdit`, undo/redo |
| Keyboard | arrows, Home/End (+Ctrl), PageUp/Down, Tab, Enter/F2, type-to-edit, Space (select), Delete, Ctrl+C/V/Z/Y |
| Output | `csvExport`, `api.getCsv()`, `printLayout`, `useGridStatePersistence()` |
| Other | `dir="rtl"`, `locale` strings, `loadingOverlay` / `emptyOverlay`, `flashChanges`, `cellTooltips` |

The grid never mutates your data: edits, row reorders and undo/redo are reported through `onCellEdit` /
`onRowReorder`, and you apply them.

Imperative API (`ref`): `scrollToRow`, `getState/setState/resetState`, `getSelectedRowIds`, `selectAll`, `pinRow`,
`clearFilters`, `autoSizeColumns`, `getCsv/exportCsv`, `focusCell`, `startEditing/stopEditing`, `undo/redo`.

## Server data (`tenag/query`)

```tsx
const { gridProps } = useGridQuery<Order>({
  queryKey: ["orders"],
  queryFn: ({ sorting, columnFilters, globalFilter, pagination, signal }) => api.orders({ … }),
  pageSize: 25,
});
<DataGrid {...gridProps} columns={columns} getRowId={(r) => r.id} filterable quickFilter />
```

Sort, filter and page are part of the query key, so each combination is cached; changing sort/filter resets to page 1.
Also: `useGridInfiniteQuery` (infinite scroll), `useGridTransactions` (add/update/remove in the cache),
`useOptimisticCellEdit` (instant edit, rolls back if the save fails).

## Spanning, full-width rows, flex, grouping

```tsx
const columns: GridColumnDef<Row>[] = [
  { accessorKey: "region", header: "Region", size: 120, spanRows: true },          // merge equal adjacent values
  { accessorKey: "name", header: "Name", meta: { flex: 1, minWidth: 120 },          // share spare width
    spanColumns: ({ row }) => (row.original.isTotal ? 2 : 1) },                    // widen a cell over the next column
  { accessorKey: "sales", header: "Sales", size: 100, meta: { aggregation: "sum" } }, // shown on group rows
];

<DataGrid
  data={rows} columns={columns} getRowId={(r) => r.id}
  fullWidthRows={{ when: (r) => r.isSection, render: (r) => <b>{r.name}</b>, height: 44 }}
  groupBy={["region"]}          // group rows (collapsed); api.expandAll() / collapseAll()
/>
```

- `spanRows` merges adjacent rows (sort by that column so equal values are adjacent); spans follow sorting, filtering
  and paging. Not supported together with `autoRowHeight` or `rowDrag` (a dev warning is logged).
- Full-width rows are skipped in CSV; group rows are skipped too (CSV exports the leaf records).
- Groups: ArrowRight/Left or Enter expand/collapse the focused group. Aggregations: `sum`, `avg`, `min`, `max`, `count`.
- Column virtualization renders only the visible slice of the scrolling columns (pinned columns always render).

## Totals footer

```tsx
const columns: GridColumnDef<Line>[] = [
  { accessorKey: "item", header: "Item" },
  { accessorKey: "qty", header: "Qty", meta: { total: "sum" } },
  { accessorKey: "amount", header: "Amount", meta: { total: "sum", totalFormat: (v) => `$${v.toFixed(2)}` } },
];
<DataGrid data={lines} columns={columns} getRowId={(r) => r.id} totals />
// totals={{ scopes: ["filtered", "page", "selected"], labelColumn: "item", values: serverTotals }}
```

`meta.total` is `sum | avg | min | max | count` or `(rows) => value`. The footer is pinned at the bottom, follows filters,
shows a "Selected" row once rows are ticked, and `totals.values` replaces the computed numbers with server totals.

## Status bar and menus

```tsx
<DataGrid statusBar={{ selectedTotalColumn: "amount" }} columnMenu
  contextMenu={({ defaultItems, value }) => [...defaultItems, { id: "open", label: `Open ${value}`, onSelect: () => open(value), separator: true }]} />
```

- `statusBar`: row count, filtered-of-total, selected count and an optional selected total.
- `contextMenu`: right-click, Shift+F10 or the menu key. Default items: copy, copy with headers, export CSV (when enabled), pin/unpin row, auto-size column. Pass a function to add or replace items.
- `columnMenu`: a ⋮ button on each header (sort, pin left/right, hide, auto-size). Menus are keyboard accessible (arrows, Home/End, Escape).

## Filters, export, views, tree, detail, ranges

```tsx
<DataGrid
  filterable advancedFilter groupPanel          // nested AND/OR builder, group-by bar
  excelExport views                              // .xlsx download (no dependency), saved views
  rangeSelection onCellEdit={apply}              // drag / Shift+arrows, Ctrl+C/V, Delete, fill handle
  getSubRows={(n) => n.children}                 // tree data
  masterDetail={{ height: 160, render: (row) => <DataGrid ... /> }}
/>
// column: { meta: { filterType: "set" } }       // checklist filter with search
```

- **Set filter**: `meta.filterType: "set"`; distinct values come from the data (or `meta.options`).
- **Excel export**: `excelExport` adds a toolbar button; `api.getXlsx()` returns the bytes. Dates become real Excel dates, the header is bold.
- **Saved views**: toolbar menu that stores sort, filters, columns and sizes in localStorage; `useGridViews()` for custom UI.
- **Advanced filter**: nested AND/OR conditions per column type (text, number, date, boolean). Client-side; with `serverSide`, read `api.getState().advancedFilter` and send it to your API.
- **Tree data** / **master-detail**: a chevron in the first column; ArrowRight/Left expand and collapse; `defaultExpanded` opens everything. Master-detail panels have a fixed `height`.
- **Range selection**: drag or Shift+arrows select a block; Ctrl+A selects all; Ctrl+C copies TSV; Ctrl+V pastes a block (one value fills the whole selection); Delete clears editable cells; the fill handle continues number series and repeats text. A paste or fill is reported as several `onCellEdit` events with the same `group` and undoes as one step.

## Pivot, charts, server-side row model

- **Pivot**: `pivot={{ rows: ["region"], columns: ["quarter"], values: [{ column: "sales", agg: "sum" }], totals: true }}` turns the data into a pivoted grid with one column group per pivot value. `buildPivot()` is exported for custom use. Client-side; row labels are flat (no hierarchical row groups) and there is no pivot drag-and-drop panel.
- **Charts**: `charts` adds a toolbar button and a "Chart this range" menu item that open a bar / line / pie chart of the selection or visible rows (own SVG, max 50 rows, colours via `--tenag-chart-1..8`). `Chart` and `buildChartData` are exported.
- **Server-side row model**: `useGridBlockQuery({ queryKey, queryFn(req), getRowId, blockSize })` from `tenag/query` fetches blocks (TanStack Query `useQueries`) only for the rows in view; others show skeleton rows (`isPlaceholderRow`, `onVisibleRowsChange`). Sorting, filters and the advanced filter are passed to `queryFn`. No server-side grouping or aggregation; the data array is sized to `rowCount`, so extreme counts (tens of millions) are heavy.

## What is intentionally not included

Tool panels, drag-and-drop pivot builder, server-side grouping/aggregation, rich-select / date-picker editors.

Known limits: spanned cells use `top` positioning so they can overlap following rows; group rows are counted by
pagination (TanStack behaviour); aggregations, pivot and the advanced filter run client-side over loaded rows; range
selection does not auto-scroll while dragging near an edge (use Shift+arrows or the wheel); the group panel adds/reorders/removes
columns with controls rather than drag-and-drop.

## Contributing

tenag is open source (MIT). Issues and pull requests are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md). Security reports: [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
