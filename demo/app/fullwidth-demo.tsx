"use client";

import { DataGrid, type GridColumnDef } from "tenag";

type Row = { id: string; name: string; section?: boolean; detail?: string };

const rows: Row[] = [];
for (const s of ["Fruit", "Vegetables", "Dairy"]) {
  rows.push({ id: `s-${s}`, name: s, section: true });
  for (let i = 1; i <= 4; i++) rows.push({ id: `${s}-${i}`, name: `${s} item ${i}` });
}

const columns: GridColumnDef<Row>[] = [
  { accessorKey: "name", header: "Name", size: 260 },
  ...Array.from({ length: 8 }, (_, i): GridColumnDef<Row> => ({ id: `x${i}`, header: `Wide ${i}`, size: 220, accessorFn: (r) => (r.section ? "" : `${r.name} / ${i}`) })),
];

export function FullWidthDemo() {
  return (
    <section className="space-y-2" data-testid="fw-demo">
      <h2 className="text-lg font-medium">Full-width rows (section headers)</h2>
      <DataGrid
        data={rows}
        columns={columns}
        getRowId={(r) => r.id}
        height={320}
        fullWidthRows={{ when: (r) => !!r.section, height: 44, render: (r) => <strong>{r.name} (section)</strong> }}
      />
    </section>
  );
}
