"use client";

import { DataGrid, type GridColumnDef } from "tenag";

type Row = { id: string; region: string; dept: string; name: string; sales: number; summary?: boolean };

const rows: Row[] = [];
for (const [region, depts] of Object.entries({ EMEA: ["Sales", "Support"], APAC: ["Sales", "Ops", "Support"], AMER: ["Sales"] })) {
  for (const dept of depts) for (let i = 1; i <= 3; i++) rows.push({ id: `${region}-${dept}-${i}`, region, dept, name: `${dept} rep ${i}`, sales: i * 1200 });
}
rows.push({ id: "total", region: "Total", dept: "", name: "Grand total across all regions", sales: rows.reduce((s, r) => s + r.sales, 0), summary: true });

const columns: GridColumnDef<Row>[] = [
  { accessorKey: "region", header: "Region", size: 120, spanRows: true },
  { accessorKey: "dept", header: "Department", size: 140, spanRows: ({ anchorRow, row }) => anchorRow.original.region === row.original.region && anchorRow.original.dept === row.original.dept },
  { accessorKey: "name", header: "Name", size: 240, spanColumns: ({ row }) => (row.original.summary ? 2 : 1) },
  { accessorKey: "sales", header: "Sales", size: 120 },
];

export function SpanDemo() {
  return (
    <section className="space-y-2" data-testid="span-demo">
      <h2 className="text-lg font-medium">Row & column spanning</h2>
      <DataGrid data={rows} columns={columns} getRowId={(r) => r.id} height={420} />
    </section>
  );
}
