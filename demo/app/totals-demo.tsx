"use client";

import { DataGrid, type GridColumnDef } from "tenag";

type Row = { id: string; item: string; category: string; qty: number; price: number; amount: number };
const rows: Row[] = Array.from({ length: 60 }, (_, i) => {
  const qty = (i % 7) + 1;
  const price = 10 + (i % 5) * 5;
  return { id: String(i), item: `Item ${i + 1}`, category: ["Hardware", "Software", "Services"][i % 3]!, qty, price, amount: qty * price };
});
const money = (v: number) => `$${v.toLocaleString("en-US", { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`;

const columns: GridColumnDef<Row>[] = [
  { accessorKey: "item", header: "Item", size: 220 },
  { accessorKey: "category", header: "Category", size: 140, meta: { filterType: "set" } },
  { accessorKey: "qty", header: "Qty", size: 100, meta: { total: "sum" } },
  { accessorKey: "price", header: "Avg price", size: 140, meta: { total: "avg", totalFormat: money } },
  { accessorKey: "amount", header: "Amount", size: 160, meta: { total: "sum", totalFormat: money } },
];

export function TotalsDemo() {
  return (
    <section className="space-y-2" data-testid="totals-demo">
      <h2 className="text-lg font-medium">Totals footer (ERP)</h2>
      <DataGrid
        data={rows} columns={columns} getRowId={(r) => r.id} height={320} selection="multiple" filterable quickFilter
        totals={{ scopes: ["filtered", "page", "selected"] }} statusBar={{ selectedTotalColumn: "amount" }} contextMenu columnMenu excelExport views pagination={{ pageSize: 20 }}
      />
    </section>
  );
}
