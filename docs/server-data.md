# Server data

Import from `tenag-grid/query`. These hooks need a `QueryClientProvider` above them and return `{ query, gridProps }`: spread `gridProps` into `<DataGrid>` and add `columns` and `getRowId`.

## Paged: `useGridQuery`

```tsx
"use client";
import { DataGrid } from "tenag-grid";
import { useGridQuery } from "tenag-grid/query";

export function Orders() {
  const { gridProps } = useGridQuery<Order>({
    queryKey: ["orders"],
    pageSize: 25,
    queryFn: async ({ sorting, columnFilters, globalFilter, pagination, signal }) => {
      const res = await fetch(`/api/orders?${toQuery({ sorting, columnFilters, globalFilter, pagination })}`, { signal });
      return res.json(); // { rows: Order[], rowCount: number }
    },
  });
  return <DataGrid {...gridProps} columns={columns} getRowId={(r) => r.id} height={520} filterable quickFilter />;
}
```

Sort, filter and page are part of the query key, so every combination is cached. Changing sort or filter returns to page 1; the previous page stays visible while the next one loads.

## Infinite scroll: `useGridInfiniteQuery`

```tsx
const { gridProps } = useGridInfiniteQuery<Row>({
  queryKey: ["feed"],
  pageSize: 50,
  queryFn: ({ offset, limit, sorting, columnFilters, globalFilter, signal }) => api.rows({ offset, limit, signal }),
});
```

More rows load as the user nears the bottom (`onEndReached`, tuned with `endReachedThreshold`).

## Very large data: `useGridBlockQuery`

```tsx
const { gridProps } = useGridBlockQuery<Row>({
  queryKey: ["big"],
  blockSize: 100,
  getRowId: (r) => r.id,
  queryFn: ({ startRow, endRow, sorting, columnFilters, globalFilter, advancedFilter, signal }) =>
    api.rows({ from: startRow, to: endRow }, signal), // { rows, rowCount }
});
<DataGrid {...gridProps} columns={columns} height={560} statusBar />
```

The grid knows the total `rowCount`, shows skeleton rows for what has not loaded and fetches only the blocks around the viewport (any position, not just the next page). Blocks are cached; changing sort or filters starts again from the top.

Limits: no server-side grouping or aggregation, and the data array is sized to `rowCount`, so extreme counts (tens of millions) are heavy.

## Manual server mode

Without the hooks: pass `serverSide`, `rowCount`, `state` and `onStateChange`, and apply `sorting`, `columnFilters`, `globalFilter` and `pagination` in your fetch. The grid then does no local sorting, filtering or paging.

## Optimistic edits: `useOptimisticCellEdit`

```tsx
const onCellEdit = useOptimisticCellEdit<Order>({
  queryKey: ["orders"],
  getRowId: (r) => r.id,
  mutationFn: (edit) => api.patch(edit.rowId, { [edit.field!]: edit.newValue }),
});
<DataGrid onCellEdit={onCellEdit} ... />
```

The cache updates immediately: the value is written at the column's `accessorKey` (`edit.field`, nested paths included). If `mutationFn` rejects, only that cell goes back to its old value, so other edits made in the meantime stay, and a newer edit of the same cell is not undone. Set `invalidate: false` to skip the refetch.

For `accessorFn` columns pass `applyEdit: (row, edit) => newRow`; without it their edits are saved but only show after the refetch.

## Row transactions: `useGridTransactions`

```tsx
const tx = useGridTransactions<Order>(["orders"], (r) => r.id);
tx({ add: [newOrder], update: [{ id: "7", status: "paid" }], remove: ["3"] });
```

Add, update or remove rows in the cache without refetching, handy for websocket pushes. Pure helpers `applyRowTransaction`, `applyToQueryData` and `applyTransaction` are exported too, and `updateCachedRow(queryClient, queryKey, rowId, getRowId, (row) => newRow)` replaces one row in every cached query.

## Server totals

`totals={{ values: { qty: 1200, amount: 54000 } }}` shows server-computed totals instead of totals over the loaded rows.
