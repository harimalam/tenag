"use client";

import { useMemo } from "react";
import { DataGrid, type GridColumnDef } from "tenag";

type Row = { id: number; name: string };

/** 500 columns x 100k rows. Cell values are computed from the row id, so memory stays small. */
export function WideDemo() {
  const { columns, data } = useMemo(() => {
    const columns: GridColumnDef<Row>[] = [
      { accessorKey: "id", header: "ID", size: 80 },
      { accessorKey: "name", header: "Flex name (1)", meta: { flex: 1, minWidth: 120 } },
      ...Array.from({ length: 498 }, (_, i): GridColumnDef<Row> => ({
        id: `c${i}`, header: `Col ${i}`, size: 110, accessorFn: (r) => r.id * 1000 + i,
      })),
    ];
    const data: Row[] = Array.from({ length: 100_000 }, (_, r) => ({ id: r, name: `Row ${r}` }));
    return { columns, data };
  }, []);
  return (
    <section className="space-y-2" data-testid="wide-demo">
      <h2 className="text-lg font-medium">Wide grid: 500 columns × 100,000 rows</h2>
      <DataGrid data={data} columns={columns} getRowId={(r) => String(r.id)} height={360} pinnedStart={["id"]} />
    </section>
  );
}
