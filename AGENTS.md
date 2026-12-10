# AGENTS.md: using `tenag-grid` correctly

Instructions for AI coding agents (Claude Code, Cursor, Copilot, Codex, Windsurf, etc.) writing code that uses the `tenag-grid` package (the tenAG data grid). Machine-readable index: `llms.txt`; full reference: `llms-full.txt`; recipes: `docs/recipes.md`. All three ship inside the npm package (`node_modules/tenag-grid/`).

## What tenAG is (and is not)

- A React data grid on TanStack Table v9. Column definitions are **TanStack column defs** (`accessorKey`, `accessorFn`, `header`, `cell`, `size`, `id`) plus a `meta` object for grid features.
- It is **not AG Grid**. There is no `rowData`, `columnDefs`, `colDef`, `gridOptions`, `AgGridReact`, `valueGetter` or `cellRenderer`. Translate: `rowData` → `data`, `columnDefs` → `columns`, `field` → `accessorKey`, `headerName` → `header`, `width` → `size`, `valueGetter` → `accessorFn`, `cellRenderer` → `cell`.
- MIT, no license key. Never add one.

## Setup checklist (do all of these)

1. `pnpm add tenag-grid` (and `@tanstack/react-query` only if using `tenag-grid/query`). Peer deps: react 18.3+/19.
2. Import the CSS once, globally: `@import "tenag-grid/styles.css";` (CSS file) or `import "tenag-grid/styles.css";` (root layout).
3. Render `<DataGrid>` in a file that starts with `"use client"`. In Next.js App Router, pass serializable data from a Server Component into a small client wrapper. Functions (`getRowId`, `cell`, `onCellEdit`, ...) cannot be passed from a Server Component to a Client Component.
4. Give the grid `height` (e.g. `height={480}` or `"70vh"`). Without it there is no scroll viewport and virtualization cannot work.
5. Pass `getRowId={(r) => r.id}`. Without it, row identity is the index and selection, editing, pinning and animations break when data is sorted or changes.
6. Define `columns` **outside** the component or wrap in `useMemo`. A new array every render resets column state and wastes work.

## Common tasks → props

| Task | Do this |
|---|---|
| Sort | on by default; Shift+click for multi-sort |
| Column filters | `filterable` + `meta.filterType` ("text" \| "number" \| "date" \| "boolean" \| "set") per column; each filter has an operator menu, and a column filter's value is a string (default operator) or `{ op, value, value2? }` |
| Search box | `quickFilter` |
| Row selection | `selection="single" \| "multiple"`; read with `ref.current.getSelectedRowIds()` or `state.rowSelection` |
| Editing | `meta: { editable: true, editor: "text" \| "number" \| "date" \| "select" \| "largeText" \| "checkbox" }` + `onCellEdit` that updates your data |
| Pagination | `pagination={{ pageSize: 25 }}` |
| Server sort/filter/page | `useGridQuery` from `tenag-grid/query`, spread `gridProps` |
| Infinite scroll | `useGridInfiniteQuery` |
| 100k+ rows from server | `useGridBlockQuery` (block-based, skeleton rows) |
| Column totals (ERP) | `totals` prop + `meta.total: "sum" \| "avg" \| "min" \| "max" \| "count" \| fn` |
| Group rows + subtotals | `groupBy={["col"]}` + `meta.aggregation` |
| Pivot | `pivot={{ rows, columns, values }}` |
| Pin columns | `pinnedStart={["id"]}` / `pinnedEnd={["actions"]}` |
| Export | `csvExport`, `excelExport`, or `ref.current.getCsv()/getXlsx()` |
| Charts from selection | `charts` (+ `rangeSelection`) |
| Dark mode | add `.dark` or `data-theme="dark"` on an ancestor |
| Retheme | override `--tenag-*` CSS variables or `<ThemeProvider theme={createTheme({...})}>` |
| RTL | `dir="rtl"` |

## Rules that avoid bugs

- **Immutable data:** the grid never writes to `data`. In `onCellEdit` copy and replace the row in your state (or call your API). Apply `edit.newValue` at `edit.field` (the column's `accessorKey`, possibly nested) of the row with id `edit.rowId`: `applyCellEdit(row, edit)` does it. Never write to `row[edit.columnId]`: `accessorKey: "a.b"` has the id `a_b`. Undo/redo and paste/fill also arrive through `onCellEdit` (check `edit.source`; edits with the same `edit.group` came from one paste/fill). Pasted text the column's editor would refuse (not a decimal number, not an ISO `YYYY-MM-DD` day, a checkbox word other than true/yes/1/false/no/0, a value `validate` rejects) is skipped without an edit, and so is Delete when `validate` rejects the empty value.
- **Controlled state is optional:** use `initialState` for defaults (re-applies when it changes), `state` + `onStateChange` to control slices (slices you omit stay internal). Do not pass `state={{}}` expecting to reset: call `ref.current.resetState()`.
- **`serverSide` is exclusive:** with `serverSide`, the grid does not sort/filter/page locally; your fetch function must apply `sorting`, `columnFilters`, `globalFilter`, `pagination`. `rowCount` is the server total. The `tenag-grid/query` hooks wire all of this; prefer them.
- **Ref API:** `const ref = useRef<GridApi>(null); <DataGrid ref={ref} .../>`. Methods: `scrollToRow`, `getState`, `setState`, `resetState`, `getSelectedRowIds`, `selectAll`, `pinRow`, `clearFilters`, `autoSizeColumns`, `getCsv`, `exportCsv`, `getXlsx`, `exportXlsx`, `focusCell`, `startEditing`, `stopEditing`, `undo`, `redo`, `expandAll`, `collapseAll`.
- **Row spanning** (`spanRows`) needs equal values adjacent (sort first) and does not work with `autoRowHeight` or `rowDrag`.
- **`rowDrag`** is disabled while sorting or filters are active; reorder your own array in `onRowReorder`.
- **Cell/column renderers** use TanStack's `cell: ({ getValue, row }) => ...`. `row.original` is your data object.
- **Column ids:** `accessorKey` doubles as the column id. For `accessorFn` columns you must set `id`.
- **Tailwind:** styles are in `@layer tenag`. With Tailwind v4, put `@layer theme, base, tenag, components, utilities;` before `@import "tailwindcss"` in the global CSS, or the grid's rules beat utilities passed through `className` / `classNames`. Tailwind v3 utilities always win. Do not use `!important`.
- **Do not wrap the grid in an element with `overflow: hidden` and no height**; give the grid its own `height`.
- **Imports:** `import { DataGrid } from "tenag-grid"`; hooks from `"tenag-grid/query"`; theme from `"tenag-grid/theme"`. There is no default export.
- **Types:** `GridColumnDef<Row>`, `DataGridProps<Row>`, `GridApi`, `GridState`, `CellEditEvent<Row>`, `GridLocale`.

## Not built (do not promise these to the user)

Server-side grouping/aggregation, tool panels (sidebar), drag-and-drop pivot builder, rich-select and date-picker cell editors beyond the built-in `select`/`date` editors. Pivot and advanced filter run client-side over loaded rows. Range selection does not auto-scroll while dragging at an edge (Shift+arrows work). Check README "Known limits" before claiming a feature.

## Verify your work

- The grid renders rows only inside a sized viewport: in tests (jsdom) mock element sizes; in browsers confirm `height` is set.
- Accessibility roles are `grid`, `row`, `columnheader`, `gridcell`; query by these in tests.
- Rows are keyed by `data-rid` (row id) and cells by `data-cid` (column id) for e2e selectors.
