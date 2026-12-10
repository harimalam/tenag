"use client";

import { useRef } from "react";
import { DataGrid, type GridApi, type GridColumnDef } from "tenag";

type Row = { id: string; country: string; sport: string; athlete: string; gold: number; silver: number };
const countries = ["Norway", "Japan", "Brazil", "Kenya"];
const sports = ["Swimming", "Rowing", "Athletics"];
const rows: Row[] = [];
for (const c of countries) for (const s of sports) for (let i = 1; i <= 3; i++)
  rows.push({ id: `${c}-${s}-${i}`, country: c, sport: s, athlete: `${c} ${s} #${i}`, gold: (i * 2) % 3, silver: i % 2 });

const columns: GridColumnDef<Row>[] = [
  { accessorKey: "country", header: "Country", size: 200 },
  { accessorKey: "sport", header: "Sport", size: 180 },
  { accessorKey: "athlete", header: "Athlete", size: 220 },
  { accessorKey: "gold", header: "Gold", size: 100, meta: { aggregation: "sum" } },
  { accessorKey: "silver", header: "Silver", size: 100, meta: { aggregation: "sum" } },
];

export function GroupDemo() {
  const api = useRef<GridApi>(null);
  return (
    <section className="space-y-2" data-testid="group-demo">
      <h2 className="text-lg font-medium">Row grouping + aggregation</h2>
      <div className="flex gap-2 text-sm">
        <button className="rounded border px-2 py-1" onClick={() => api.current?.expandAll()}>Expand all</button>
        <button className="rounded border px-2 py-1" onClick={() => api.current?.collapseAll()}>Collapse all</button>
      </div>
      <DataGrid ref={api} data={rows} columns={columns} getRowId={(r) => r.id} groupBy={["country", "sport"]} height={360} csvExport />
    </section>
  );
}
