# tenag recipes

Copy-paste examples. All grids live in a file that starts with `"use client"`. Types: `Row` is your own row type.

## 1. Basic grid

```tsx
"use client";
import { DataGrid, type GridColumnDef } from "@harimalam/tenag";

type Row = { id: string; name: string; age: number; active: boolean };
const columns: GridColumnDef<Row>[] = [
  { accessorKey: "name", header: "Name", size: 200 },
  { accessorKey: "age", header: "Age", size: 90, meta: { filterType: "number" } },
  { accessorKey: "active", header: "Active", size: 100, meta: { filterType: "boolean" } },
];

export function Grid({ rows }: { rows: Row[] }) {
  return <DataGrid data={rows} columns={columns} getRowId={(r) => r.id} height={480} filterable quickFilter />;
}
```

## 2. Next.js App Router: server data into a client grid

```tsx
// app/people/page.tsx (Server Component)
import { PeopleGrid } from "./people-grid";
export default async function Page() {
  const people = await db.person.findMany();     // plain serializable objects
  return <PeopleGrid people={people} />;
}
```
```tsx
// app/people/people-grid.tsx
"use client";
import { DataGrid } from "@harimalam/tenag";
import { columns, type Person } from "./columns";   // columns contain functions, so define them in a client module
export function PeopleGrid({ people }: { people: Person[] }) {
  return <DataGrid data={people} columns={columns} getRowId={(p) => p.id} height="70vh" />;
}
```
Global CSS (`app/globals.css`): `@import "@harimalam/tenag/styles.css";`

## 3. Editable grid (you own the data)

```tsx
"use client";
import { useState } from "react";
import { DataGrid, type GridColumnDef } from "@harimalam/tenag";

const columns: GridColumnDef<Row>[] = [
  { accessorKey: "name", header: "Name", meta: { editable: true, validate: (v) => (String(v).trim() ? null : "Required") } },
  { accessorKey: "stage", header: "Stage", meta: { editable: true, editor: "select", options: ["Lead", "Won", "Lost"] } },
  { accessorKey: "amount", header: "Amount", meta: { editable: true, editor: "number" } },
];

export function Editable({ initial }: { initial: Row[] }) {
  const [rows, setRows] = useState(initial);
  return (
    <DataGrid
      data={rows} columns={columns} getRowId={(r) => r.id} height={400}
      onCellEdit={(e) => setRows((rs) => rs.map((r) => (r.id === e.rowId ? { ...r, [e.columnId]: e.newValue } : r)))}
    />
  );
}
```
Ctrl+Z / Ctrl+Y undo and redo; they arrive as further `onCellEdit` calls.

## 4. Server-side sorting, filtering, pagination (TanStack Query)

```tsx
"use client";
import { DataGrid } from "@harimalam/tenag";
import { useGridQuery } from "@harimalam/tenag/query";

export function Orders() {
  const { gridProps } = useGridQuery<Order>({
    queryKey: ["orders"],
    pageSize: 25,
    queryFn: async ({ sorting, columnFilters, globalFilter, pagination, signal }) => {
      const qs = new URLSearchParams({
        page: String(pagination.pageIndex), size: String(pagination.pageSize),
        sort: sorting.map((s) => `${s.id}:${s.desc ? "desc" : "asc"}`).join(","),
        q: globalFilter,
        filters: JSON.stringify(columnFilters),
      });
      const res = await fetch(`/api/orders?${qs}`, { signal });
      return res.json();                    // must return { rows: Order[], rowCount: number }
    },
  });
  return <DataGrid {...gridProps} columns={columns} getRowId={(r) => r.id} height={520} filterable quickFilter />;
}
```
The app needs a `QueryClientProvider` above this component.

## 5. 100,000+ server rows (block loading)

```tsx
const { gridProps } = useGridBlockQuery<Row>({
  queryKey: ["big"],
  blockSize: 100,
  getRowId: (r) => r.id,
  queryFn: async ({ startRow, endRow, sorting, columnFilters, globalFilter, signal }) => {
    const res = await fetch(`/api/rows?from=${startRow}&to=${endRow}`, { signal });
    return res.json();                      // { rows, rowCount } where rowCount is the server total
  },
});
<DataGrid {...gridProps} columns={columns} height={560} statusBar />
```
Rows not loaded yet render as skeletons. Only blocks near the viewport are fetched and cached.

## 6. ERP table with totals

```tsx
const money = (v: number) => `$${v.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
const columns: GridColumnDef<Line>[] = [
  { accessorKey: "item", header: "Item" },
  { accessorKey: "qty", header: "Qty", meta: { total: "sum" } },
  { accessorKey: "price", header: "Avg price", meta: { total: "avg", totalFormat: money } },
  { accessorKey: "amount", header: "Amount", meta: { total: "sum", totalFormat: money } },
];
<DataGrid data={lines} columns={columns} getRowId={(l) => l.id} height={400} selection="multiple" filterable
  totals={{ scopes: ["filtered", "page", "selected"] }} pagination={{ pageSize: 20 }} statusBar={{ selectedTotalColumn: "amount" }} />
```
For server totals pass `totals={{ values: { qty: 120, amount: 5400 } }}`.

## 7. Grouping with subtotals

```tsx
const columns: GridColumnDef<Sale>[] = [
  { accessorKey: "region", header: "Region" },
  { accessorKey: "product", header: "Product" },
  { accessorKey: "amount", header: "Amount", meta: { aggregation: "sum" } },
];
<DataGrid data={sales} columns={columns} getRowId={(s) => s.id} height={420} groupBy={["region"]} groupPanel />
// ref.current?.expandAll() / collapseAll()
```

## 8. Pivot table

```tsx
<DataGrid data={sales} columns={columns} getRowId={(s) => s.id} height={420} charts
  pivot={{ rows: ["region"], columns: "quarter", values: [{ column: "amount", agg: "sum", label: "Sales" }], totals: true }} />
```
`columns` is a single column id; `rows` is an array of column ids.

## 9. Spreadsheet features (range select, copy/paste, fill, Excel)

```tsx
<DataGrid data={rows} columns={editableColumns} getRowId={(r) => r.id} height={420}
  rangeSelection excelExport csvExport contextMenu columnMenu onCellEdit={apply} />
```
Drag or Shift+arrows to select; Ctrl+C / Ctrl+V; drag the fill handle to continue number series.

## 10. Pinned columns, flex columns, spanning

```tsx
const columns: GridColumnDef<Row>[] = [
  { accessorKey: "id", header: "ID", size: 80 },
  { accessorKey: "name", header: "Name", meta: { flex: 1, minWidth: 140 } },
  { accessorKey: "region", header: "Region", size: 120, spanRows: true },   // merge equal adjacent values (sort first)
  { id: "actions", header: "", size: 90, cell: ({ row }) => <button onClick={() => open(row.original)}>Open</button> },
];
<DataGrid data={rows} columns={columns} getRowId={(r) => r.id} height={420} pinnedStart={["id"]} pinnedEnd={["actions"]} />
```

## 11. Theming

```css
:root, .dark {
  --tenag-color-primary: var(--color-indigo-600);   /* Tailwind v4 theme variable */
  --tenag-row-height: 36px;
  --tenag-radius: 6px;
}
```
```tsx
import { ThemeProvider, createTheme } from "@harimalam/tenag/theme";
<ThemeProvider theme={createTheme({ colorPrimary: "#059669", rowHeight: "36px" })}><DataGrid … /></ThemeProvider>
```
Tokens: `colorBg, colorSurface, colorBorder, colorText, colorTextMuted, colorPrimary, colorPrimaryContrast, colorRowHover, colorRowSelected, colorRowStripe, colorFocus, fontFamily, fontSize, radius, rowHeight, headerHeight, cellPaddingX` (CSS: `--tenag-color-primary`, `--tenag-row-height`, ...).

## 12. Persisting state and saved views

```tsx
<DataGrid … views />                       // toolbar "Views" menu, stored in localStorage

// custom persistence: returns { initialState, onStateChange, reset }
const persist = useGridStatePersistence("orders-grid");
<DataGrid {...persist} … />                // restores after mount (no hydration mismatch), saves debounced
```
