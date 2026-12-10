# FAQ and limits

## Is it really free?

Yes. tenAG is MIT licensed with no license keys, no watermark and no paid tier. It builds on TanStack Table, TanStack Virtual, TanStack Query and dnd-kit, which are also MIT.

## How does it compare with AG Grid?

tenAG covers the AG Grid Community feature set and many features AG Grid sells as Enterprise: row grouping with aggregation, pivoting, range selection with a fill handle, Excel export, a set filter, integrated charts, master/detail, tree data, a server-side row model with blocks, context menus and a status bar. It is not API-compatible: columns are TanStack column defs.

### Migrating from AG Grid

| AG Grid | tenAG |
|---|---|
| `rowData` | `data` |
| `columnDefs` | `columns` (TanStack defs) |
| `field` / `headerName` / `width` | `accessorKey` / `header` / `size` |
| `valueGetter` | `accessorFn` (with an `id`) |
| `cellRenderer` | `cell: ({ getValue, row }) => …` |
| `editable: true` | `meta.editable: true` |
| `filter: "agNumberColumnFilter"` | `meta.filterType: "number"` and `filterable` |
| `rowSelection: "multiple"` | `selection="multiple"` |
| `pinned: "left"` | `pinnedStart={[id]}` |
| `rowGroup` / `aggFunc` | `groupBy` / `meta.aggregation` |
| pinned bottom totals row | `totals` and `meta.total` |
| `onCellValueChanged` | `onCellEdit` |
| `gridApi.*` | `ref` (`GridApi`) |
| `rowModelType: "serverSide"` | `useGridBlockQuery` / `useGridQuery` |
| `pivotMode` | `pivot` |

## What is not included

- Server-side grouping and aggregation (the block row model loads and sorts/filters on the server only)
- A tool-panel sidebar (columns/filters panels)
- A drag-and-drop pivot builder (pivot is configured with the `pivot` prop)
- Rich-select and date-picker cell editors beyond the built-in `select` and `date` editors
- Edge auto-scroll while drag-selecting a range (use Shift+arrows or the wheel)

Contributions for any of these are welcome, see [CONTRIBUTING.md](../CONTRIBUTING.md).

## Known limits

- Pivot, aggregations and the advanced filter run on the client over loaded rows.
- Row spanning needs equal values to be adjacent (sort first) and does not work with `autoRowHeight` or `rowDrag`.
- Spanned cells use `top` positioning so they can overlap the rows they cover.
- Group rows count towards pagination (TanStack behaviour).
- Charts show at most 50 rows.
- Block loading sizes the data array to `rowCount`; tens of millions of rows are heavy.

## Troubleshooting

**The grid is empty or has no scrollbar.** Give it a `height` (number or CSS length) and make sure a parent does not collapse it.

**The grid, or something next to it, gets wider when a column grows.** A CSS grid or flex parent is sizing itself from the grid's column widths. In a CSS grid use `grid-template-columns: minmax(0, 1fr)` (a plain `1fr` or `auto` track grows with the content); in a flex row give the wrapper `min-width: 0`.

**Selection, edits or animations act on the wrong row after sorting.** Pass `getRowId` with a stable unique id.

**Column widths or order reset on every render.** The `columns` array changes identity each render; move it to module scope or wrap it in `useMemo`.

**Styles are missing or unstyled.** Import `tenag-grid/styles.css` once globally.

**"Functions cannot be passed directly to Client Components" in Next.js.** Column definitions and callbacks contain functions. Define them in a client module (`"use client"`) and pass only serializable data from Server Components.

**My edit is not saved.** The grid never mutates `data`. Apply `onCellEdit` to your state or API and pass the new data back.

**Row drag handles are disabled.** Reordering is turned off while sorting or filters are active; clear them first.

**A warning about `spanRows` appears.** `spanRows` is not supported with `autoRowHeight` or `rowDrag`.

## Browser support

Modern evergreen browsers. Server rendering is supported: the first rows render on the server and the grid measures itself after mount.
