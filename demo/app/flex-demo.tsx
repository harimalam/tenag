"use client";

import { DataGrid, type GridColumnDef } from "tenag";

type Row = { id: string; a: string; b: string; c: number };
const rows: Row[] = Array.from({ length: 20 }, (_, i) => ({ id: String(i), a: `A ${i}`, b: `B ${i}`, c: i }));
const columns: GridColumnDef<Row>[] = [
  { accessorKey: "a", header: "Flex 1", meta: { flex: 1, minWidth: 80 } },
  { accessorKey: "b", header: "Flex 2", meta: { flex: 2, minWidth: 80 } },
  { accessorKey: "c", header: "Fixed", size: 120 },
];

export function FlexDemo() {
  return (
    <section className="space-y-2" data-testid="flex-demo">
      <h2 className="text-lg font-medium">Flex columns</h2>
      <div style={{ resize: "horizontal", overflow: "hidden", width: "100%", maxWidth: "100%" }} data-testid="flex-wrap">
        <DataGrid data={rows} columns={columns} getRowId={(r) => r.id} height={200} />
      </div>
    </section>
  );
}
