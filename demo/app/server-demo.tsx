"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DataGrid, type GridColumnDef } from "tenag";
import { useGridInfiniteQuery, useGridQuery, useOptimisticCellEdit } from "tenag/query";

type Order = { id: string; customer: string; amount: number; status: string };

const statuses = ["new", "paid", "shipped", "refunded"];
let DB: Order[] = Array.from({ length: 2_000 }, (_, i) => ({
  id: String(i), customer: `Customer ${i}`, amount: 10 + ((i * 37) % 990), status: statuses[i % 4]!,
}));

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function fetchOrders({ sorting, columnFilters, globalFilter, offset, limit }: {
  sorting: { id: string; desc: boolean }[]; columnFilters: { id: string; value: unknown }[]; globalFilter: string; offset: number; limit: number;
}) {
  await sleep(250);
  let rows = DB.slice();
  for (const f of columnFilters) {
    if (f.id === "customer") rows = rows.filter((r) => r.customer.toLowerCase().includes(String(f.value).toLowerCase()));
    if (f.id === "status") rows = rows.filter((r) => r.status === f.value);
  }
  if (globalFilter) rows = rows.filter((r) => `${r.customer} ${r.status}`.toLowerCase().includes(globalFilter.toLowerCase()));
  const s = sorting[0];
  if (s) rows.sort((a, b) => ((a as never)[s.id] > (b as never)[s.id] ? 1 : -1) * (s.desc ? -1 : 1));
  return { rows: rows.slice(offset, offset + limit), rowCount: rows.length };
}

const columns: GridColumnDef<Order>[] = [
  { accessorKey: "id", header: "#", size: 80, enableSorting: false, enableColumnFilter: false },
  { accessorKey: "customer", header: "Customer", size: 220, meta: { editable: true } },
  { accessorKey: "amount", header: "Amount", size: 120, cell: (c) => `$${c.getValue() as number}`, enableColumnFilter: false },
  { accessorKey: "status", header: "Status", size: 140, meta: { editable: true, editor: "select", options: statuses } },
];

function Paged() {
  const { gridProps, query } = useGridQuery<Order>({
    queryKey: ["orders"],
    queryFn: ({ sorting, columnFilters, globalFilter, pagination }) =>
      fetchOrders({ sorting, columnFilters, globalFilter, offset: pagination.pageIndex * pagination.pageSize, limit: pagination.pageSize }),
    pageSize: 10,
  });
  const { onCellEdit } = useOptimisticCellEdit<Order>({
    queryKey: ["orders"],
    getRowId: (r) => r.id,
    mutationFn: async (e) => {
      await sleep(300);
      if (e.columnId === "customer" && String(e.newValue).toLowerCase() === "fail") throw new Error("Server rejected the edit");
      DB = DB.map((r) => (r.id === e.rowId ? { ...r, [e.columnId]: e.newValue } : r));
    },
  });
  return (
    <section>
      <h2 className="mb-1 text-lg font-semibold">Server-side (TanStack Query) {query.isFetching && <span className="text-sm text-slate-500">· loading…</span>}</h2>
      <p className="mb-2 text-sm text-slate-500">Sort, filter, search and paging all run on the mock API. Edit a customer to “fail” to see the optimistic update roll back.</p>
      <DataGrid {...gridProps} columns={columns} getRowId={(r) => r.id} filterable quickFilter onCellEdit={onCellEdit} height={420} />
    </section>
  );
}

function Infinite() {
  const { gridProps } = useGridInfiniteQuery<Order>({ queryKey: ["orders-inf"], queryFn: fetchOrders, pageSize: 50 });
  return (
    <section>
      <h2 className="mb-1 text-lg font-semibold">Infinite scroll</h2>
      <p className="mb-2 text-sm text-slate-500">Rows load 50 at a time as you near the bottom.</p>
      <DataGrid {...gridProps} columns={columns} getRowId={(r) => r.id} quickFilter height={320} />
    </section>
  );
}

export function ServerDemo() {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <div className="space-y-10">
        <Paged />
        <Infinite />
      </div>
    </QueryClientProvider>
  );
}
