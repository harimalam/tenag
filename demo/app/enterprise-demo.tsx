"use client";

import { useState } from "react";
import { DataGrid, type CellEditEvent, type GridColumnDef } from "tenag";

type Item = { id: string; product: string; region: string; qty: number; price: number };
const regions = ["EMEA", "APAC", "AMER"];
const initial: Item[] = Array.from({ length: 24 }, (_, i) => ({ id: String(i), product: `Product ${i + 1}`, region: regions[i % 3]!, qty: i + 1, price: 10 }));

const itemCols: GridColumnDef<Item>[] = [
  { accessorKey: "product", header: "Product", size: 180, meta: { editable: true } },
  { accessorKey: "region", header: "Region", size: 120, meta: { filterType: "set" } },
  { accessorKey: "qty", header: "Qty", size: 100, meta: { editable: true, editor: "number", filterType: "number", total: "sum" } },
  { accessorKey: "price", header: "Price", size: 100, meta: { editable: true, editor: "number", filterType: "number" } },
];

/** Range selection + fill handle on editable cells, advanced filter, group panel, set filter, Excel export. */
function RangeGrid() {
  const [rows, setRows] = useState(initial);
  const apply = (e: CellEditEvent<Item>) =>
    setRows((rs) => rs.map((r) => (r.id === e.rowId ? { ...r, [e.columnId]: e.newValue } : r)));
  return (
    <section className="space-y-2" data-testid="range-demo">
      <h2 className="text-lg font-medium">Range selection, fill handle, advanced filter, group panel</h2>
      <p className="text-sm opacity-70">Drag or Shift+arrows to select · Ctrl+C / Ctrl+V · drag the small square (fill handle) to fill down.</p>
      <DataGrid
        data={rows} columns={itemCols} getRowId={(r) => r.id} height={420} filterable rangeSelection onCellEdit={apply}
        advancedFilter groupPanel excelExport totals statusBar
      />
    </section>
  );
}

type Node = { id: string; name: string; size: number; children?: Node[] };
const tree: Node[] = [
  { id: "docs", name: "docs", size: 0, children: [{ id: "readme", name: "README.md", size: 4 }, { id: "guide", name: "guide", size: 0, children: [{ id: "intro", name: "intro.md", size: 2 }] }] },
  { id: "src", name: "src", size: 0, children: [{ id: "index", name: "index.ts", size: 9 }] },
  { id: "pkg", name: "package.json", size: 1 },
];
const nodeCols: GridColumnDef<Node>[] = [{ accessorKey: "name", header: "Name", size: 260 }, { accessorKey: "size", header: "Size (kB)", size: 120 }];

function TreeGrid() {
  return (
    <section className="space-y-2" data-testid="tree-demo">
      <h2 className="text-lg font-medium">Tree data</h2>
      <DataGrid data={tree} columns={nodeCols} getRowId={(r) => r.id} getSubRows={(r) => r.children} height={240} />
    </section>
  );
}

type Order = { id: string; customer: string; total: number; lines: { sku: string; qty: number }[] };
const orders: Order[] = Array.from({ length: 6 }, (_, i) => ({ id: `o${i}`, customer: `Customer ${i + 1}`, total: (i + 1) * 120, lines: [{ sku: `SKU-${i}A`, qty: 2 }, { sku: `SKU-${i}B`, qty: 5 }] }));
const orderCols: GridColumnDef<Order>[] = [{ accessorKey: "customer", header: "Customer", size: 220 }, { accessorKey: "total", header: "Total", size: 120 }];
const lineCols: GridColumnDef<Order["lines"][number]>[] = [{ accessorKey: "sku", header: "SKU", size: 160 }, { accessorKey: "qty", header: "Qty", size: 80 }];

function DetailGrid() {
  return (
    <section className="space-y-2" data-testid="detail-demo">
      <h2 className="text-lg font-medium">Master / detail (nested grid)</h2>
      <DataGrid
        data={orders} columns={orderCols} getRowId={(r) => r.id} height={360}
        masterDetail={{ height: 120, render: (o) => <DataGrid data={o.lines} columns={lineCols} getRowId={(l) => l.sku} height={100} /> }}
      />
    </section>
  );
}

export function EnterpriseDemo() {
  return (
    <>
      <RangeGrid />
      <TreeGrid />
      <DetailGrid />
    </>
  );
}
