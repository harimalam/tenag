# Filtering and sorting

## Sorting

Click a header to sort ascending, again for descending, a third time to clear. Shift+click adds a column to a multi-sort. The first click is always ascending. With `serverSide`, sorting is only reported, see [Server data](server-data.md).

## Column filters

```tsx
<DataGrid filterable ... />
const columns = [
  { accessorKey: "name", header: "Name" },                                    // text (default)
  { accessorKey: "qty", header: "Qty", meta: { filterType: "number" } },
  { accessorKey: "created", header: "Created", meta: { filterType: "date" } },
  { accessorKey: "active", header: "Active", meta: { filterType: "boolean" } },
  { accessorKey: "city", header: "City", meta: { filterType: "set" } },
];
```

| Type | Behaviour |
|---|---|
| `text` | case-insensitive "contains" |
| `number` | `42`, `>30`, `>=30`, `<5`, `<=5`, `!=7`, `10-20` (inclusive range) |
| `date` | date input |
| `boolean` | all / yes / no |
| `set` | checklist of distinct values with search, select all and clear; values come from the data or `meta.options` |

Filter inputs are debounced (`filterDebounce`, default 250 ms). A "Clear filters" button appears whenever something is filtered.

## Quick filter

`quickFilter` adds a search box that matches text and number columns.

## External filter

`externalFilter={(row) => row.status !== "archived"}` is applied before the grid's own filters; use it for toggles that live outside the grid.

## Advanced filter

```tsx
<DataGrid advancedFilter ... />
```

A toolbar button opens a builder for nested AND/OR conditions with operators that fit each column type. The result is stored in `state.advancedFilter` (type `AdvGroup`). It is evaluated on the client; with `serverSide` or `useGridBlockQuery` it is passed to your API.

## Filtering and grouping

Filters apply to leaf rows; group rows are rebuilt from the filtered rows. Totals follow filters (see [Grouping, pivot and charts](analytics.md)).
