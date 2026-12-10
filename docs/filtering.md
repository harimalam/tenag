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

Every filter cell has an operator button (the lines icon at the end of the input). Open it to change how the column is matched:

| Type | Operators (first is the default) |
|---|---|
| `text` | contains, does not contain, equals, does not equal, starts with, ends with, is blank, is not blank |
| `number` | equals, does not equal, greater than, greater than or equal, less than, less than or equal, between, is blank, is not blank |
| `date` | on, before, after, is blank, is not blank |
| `boolean` | all / yes / no |
| `set` | checklist of distinct values with search, select all and clear; values come from the data or `meta.options` |

With the default operator you can still type the short number syntax: `42`, `>30`, `>=30`, `<5`, `<=5`, `!=7`, `10-20` (inclusive range).

Filter inputs are debounced (`filterDebounce`, default 250 ms).

### Filter values in state and on the server

`getState().columnFilters` holds one value per column (`ColumnFilterValue`):

- A **string** for the default operator (contains / equals / on). This is the same shape as before operators existed, so saved state and simple server mappings keep working.
- An **object** `{ op, value, value2? }` for any other operator, for example `{ op: "gt", value: "30" }` or `{ op: "between", value: "30", value2: "50" }`. `op` is one of the advanced-filter operators (`contains`, `startsWith`, `gt`, `between`, `before`, `blank`, ...).
- The same object can carry a second condition: `{ op: "gt", value: "30", join: "and", second: { op: "lt", value: "50" } }` (`join` is `"and"` or `"or"`). A second condition with no value yet is ignored. With `serverSide`, map `join` and `second` as well.

The funnel button in each filter cell opens a popup: an operator dropdown, the value, and (once the first condition has a value) AND / OR and a second condition, plus a Reset button. Changes apply as you type.

With `serverSide`, map both shapes to your API.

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

Date filters are typed as `dd/mm/yyyy` (the grid adds the slashes) and stored as ISO `yyyy-mm-dd`, so `ColumnFilterValue` and server mappings keep using ISO days.

## When a table does not need all of it

- **No filter row:** leave `filterable` off. `quickFilter` adds only the search box.
- **Some columns only:** set `enableColumnFilter: false` on the columns that should not filter (an ID or an actions column). Their filter cell stays empty; if no column can filter, the filter row is not drawn.
- **Simple inputs:** `filterOperators={false}` removes the operator button and popup, leaving one plain input per column that uses the column's default operator (contains for text, equals for numbers, on for dates). Set and boolean filters are unchanged.
