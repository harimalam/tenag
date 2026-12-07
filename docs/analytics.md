# Grouping, pivot and charts

## Row grouping and aggregation

```tsx
const columns: GridColumnDef<Sale>[] = [
  { accessorKey: "region", header: "Region" },
  { accessorKey: "product", header: "Product" },
  { accessorKey: "amount", header: "Amount", meta: { aggregation: "sum" } },
];
<DataGrid data={sales} columns={columns} getRowId={(s) => s.id} height={420} groupBy={["region"]} groupPanel />
```

- `groupBy` lists the column ids to group by, outermost first. Group rows show a chevron, a label and the leaf count; columns with `meta.aggregation` show the aggregate (`sum`, `avg`, `min`, `max`, `count`).
- `groupPanel` adds a bar to add, remove and reorder group columns.
- Expand with click, Enter or ArrowRight/Left; `api.expandAll()` / `api.collapseAll()` do it in code.
- CSV and Excel exports contain the leaf records. Group rows count towards pagination.

## Pivot tables

```tsx
<DataGrid
  data={sales}
  columns={columns}
  getRowId={(s) => s.id}
  height={420}
  pivot={{
    rows: ["region"],
    columns: "quarter",
    values: [{ column: "amount", agg: "sum", label: "Sales" }],
    totals: true,
  }}
/>
```

`data` and `columns` stay your raw ones; the grid pivots them. Each distinct value of `columns` becomes a column group, and `totals` adds a grand-total group. Without `columns` the result is a plain "group by" table. `buildPivot()` is exported if you want the pivoted rows yourself.

Limits: client-side only, flat row labels (no hierarchical row groups) and no drag-and-drop pivot panel.

## Charts

```tsx
<DataGrid charts rangeSelection ... />
```

`charts` adds a toolbar **Chart** button and a "Chart this range" context-menu item. The dialog shows a bar, line or pie chart of the selected cells (or the first 50 visible rows) and can be closed with Escape. Charts are dependency-free SVG; colours come from `--tenag-chart-1` … `--tenag-chart-8`. `Chart` and `buildChartData` are exported for use outside the grid.

## Totals footer

```tsx
const columns: GridColumnDef<Line>[] = [
  { accessorKey: "item", header: "Item" },
  { accessorKey: "qty", header: "Qty", meta: { total: "sum" } },
  { accessorKey: "amount", header: "Amount", meta: { total: "sum", totalFormat: (v) => `$${v.toFixed(2)}` } },
];
<DataGrid data={lines} columns={columns} getRowId={(l) => l.id} totals={{ scopes: ["filtered", "page", "selected"] }} />
```

A pinned footer lines up with its columns. Scopes: `filtered` (all rows that pass the filters), `page` (current page) and `selected` (appears once rows are ticked). `labelColumn` chooses where "Total" is written; `values` replaces computed numbers with server totals. `meta.total` can be a function `(rows) => value` for weighted averages and the like.

## Status bar

`statusBar` shows the row count, filtered-of-total and the selected count. `statusBar={{ selectedTotalColumn: "amount" }}` adds the sum of that column over the selected rows. In server mode pass `rowCount`.
