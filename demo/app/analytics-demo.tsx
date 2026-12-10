"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DataGrid, type GridColumnDef } from "tenag";
import { useGridBlockQuery, type BlockRequest } from "tenag/query";

type Sale = { id: string; region: string; product: string; quarter: string; amount: number };
const sales: Sale[] = [];
for (const region of ["EMEA", "APAC", "AMER"]) for (const product of ["Laptop", "Phone", "Tablet"]) for (const quarter of ["Q1", "Q2", "Q3", "Q4"])
  sales.push({ id: `${region}-${product}-${quarter}`, region, product, quarter, amount: ((region.length * 37 + product.length * 53 + quarter.charCodeAt(1) * 11) % 90) * 100 + 500 });

const saleCols: GridColumnDef<Sale>[] = [
  { accessorKey: "region", header: "Region", size: 130 },
  { accessorKey: "product", header: "Product", size: 130 },
  { accessorKey: "quarter", header: "Quarter", size: 100 },
  { accessorKey: "amount", header: "Amount", size: 120, meta: { filterType: "number" } },
];

function PivotDemo() {
  const [on, setOn] = useState(true);
  return (
    <section className="space-y-2" data-testid="pivot-demo">
      <h2 className="text-lg font-medium">Pivot table + charts</h2>
      <button className="rounded border px-2 py-1 text-sm" onClick={() => setOn((v) => !v)}>Pivot: {on ? "on" : "off"}</button>
      <DataGrid
        data={sales} columns={saleCols} getRowId={(r) => r.id} height={320} charts totals
        pivot={on ? { rows: ["region"], columns: "quarter", values: [{ column: "amount", agg: "sum", label: "Sales" }] } : undefined}
      />
    </section>
  );
}

type Row = { id: string; name: string; amount: number };
const TOTAL = 100_000;
const rowsCols: GridColumnDef<Row>[] = [
  { accessorKey: "id", header: "#", size: 100 },
  { accessorKey: "name", header: "Customer", size: 220 },
  { accessorKey: "amount", header: "Amount", size: 140 },
];
const mockFetch = async (r: BlockRequest) => {
  await new Promise((res) => setTimeout(res, 250));
  const desc = r.sorting[0]?.desc;
  const n = Math.min(r.endRow, TOTAL) - r.startRow;
  return {
    rowCount: TOTAL,
    rows: Array.from({ length: n }, (_, k) => {
      const i = r.startRow + k;
      const idx = r.sorting.length && desc ? TOTAL - 1 - i : i;
      return { id: String(idx), name: `Customer ${idx}`, amount: (idx * 37) % 9973 };
    }),
  };
};

function Blocks() {
  const { gridProps, blocks } = useGridBlockQuery<Row>({ queryKey: ["blocks"], queryFn: mockFetch, getRowId: (r) => r.id, blockSize: 100 });
  return (
    <div>
      <p className="text-sm opacity-70" data-testid="block-count">Blocks loaded: {blocks.filter((b) => b.data).length}</p>
      <DataGrid {...gridProps} columns={rowsCols} height={300} statusBar />
    </div>
  );
}

export function AnalyticsDemo() {
  const [client] = useState(() => new QueryClient());
  return (
    <>
      <PivotDemo />
      <section className="space-y-2" data-testid="blocks-demo">
        <h2 className="text-lg font-medium">Server-side row model: 100,000 rows loaded in blocks on demand</h2>
        <QueryClientProvider client={client}><Blocks /></QueryClientProvider>
      </section>
    </>
  );
}
