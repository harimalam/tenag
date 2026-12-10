# Columns

Columns are [TanStack Table column definitions](https://tanstack.com/table) (`accessorKey`, `accessorFn`, `header`, `cell`, `size`, `id`) plus a `meta` object for grid features. The type is `GridColumnDef<Row>`.

```tsx
const columns: GridColumnDef<Order>[] = [
  { accessorKey: "customer", header: "Customer", size: 220 },
  { accessorKey: "total", header: "Total", size: 120, meta: { filterType: "number", total: "sum" } },
  { id: "margin", header: "Margin", accessorFn: (r) => r.revenue - r.cost, size: 110 },
  { id: "actions", header: "", size: 90, cell: ({ row }) => <button onClick={() => open(row.original)}>Open</button> },
];
```

- `accessorKey` doubles as the column id. Columns that use `accessorFn` or no accessor need an explicit `id`.
- `cell` renders custom content; `row.original` is your data object.

## `meta` options

| Option | Type | Purpose |
|---|---|---|
| `filterType` | `"text" \| "number" \| "date" \| "boolean" \| "set"` | filter UI and matching rules |
| `headerTooltip` | `string` | native tooltip on the header |
| `flex`, `minWidth`, `maxWidth` | `number` | share leftover width, see below |
| `editable` | `boolean \| (row) => boolean` | allow inline editing |
| `editor` | `"text" \| "number" \| "date" \| "select" \| "largeText" \| "checkbox"` | which editor to use |
| `options` | `(string \| { label, value })[]` | choices for the `select` editor and `set` filter |
| `validate` | `(value, row) => string \| null \| undefined` | return a message to reject a value |
| `total` | `"sum" \| "avg" \| "min" \| "max" \| "count" \| (rows) => value` | total in the footer |
| `totalFormat` | `(value) => string` | format the total |
| `aggregation` | `"sum" \| "avg" \| "min" \| "max" \| "count"` | value shown on group rows |

The type is exported as `ColumnMetaOptions`.

## Resize, reorder, pin, hide

- **Resize**: drag the divider between headers (live, with a guide line); double-click it to fit the column to its content. `api.autoSizeColumns()` does it in code.
- **Reorder**: users drag headers to reorder columns (on by default, like AG Grid; the whole column follows with an animated settle). Turn it off with `reorderableColumns={false}`, or lock one column with `meta: { movable: false }`. Pinned columns do not move.
- **Pin**: `pinnedStart={["id"]}` and `pinnedEnd={["actions"]}` set the initial pins; users can change them from `columnMenu`.
- **Hide**: `hiddenColumns={["internalId"]}` initially; `columnChooser` adds a toggle list.
- **Column menu**: `columnMenu` adds a ⋮ menu per header (sort, pin, hide, auto-size).

## Flex columns

```tsx
{ accessorKey: "name", header: "Name", meta: { flex: 1, minWidth: 140 } },
{ accessorKey: "notes", header: "Notes", meta: { flex: 2, maxWidth: 480 } },
```

Columns with `flex` share the width left over after fixed columns, by weight, clamped to `minWidth`/`maxWidth`. When the user drags a resize handle, only that column changes: the other columns keep their current widths (they stop flexing until the sizes are reset). Flex widths are derived and never stored in grid state.

## Column groups

Nest `columns` under a header:

```tsx
{ header: "Contact", columns: [
  { accessorKey: "email", header: "Email" },
  { accessorKey: "phone", header: "Phone" },
] }
```

Group headers stay aligned with their leaves, including next to pinned columns.

## Spanning

```tsx
{ accessorKey: "region", header: "Region", spanRows: true },
{ accessorKey: "label", header: "Label", spanColumns: ({ row }) => (row.original.isTotal ? 2 : 1) },
```

- `spanRows` merges equal adjacent values, so sort by that column first. It works with sorting, filtering and paging, but not with `autoRowHeight` or `rowDrag` (a development warning is logged).
- `spanColumns` widens a cell across the following columns.
- Spanned cells use `top` positioning so they can overlap the rows they cover; keyboard navigation steps over merged cells.

## Column virtualization

`virtualizeColumns` is `"auto"` by default: with 30 or more scrolling columns, only the visible slice is rendered. Pinned columns are always rendered. Set it to `true` or `false` to force the behaviour.

## Header and cell customisation

`classNames={{ headerCell, cell, row, header, toolbar, root }}` adds classes to each part. `rowClass(row)` adds classes from data. `striped` turns on zebra rows.
