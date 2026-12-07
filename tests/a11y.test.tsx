import { render } from "@testing-library/react";
import axe from "axe-core";
import { describe, it, expect } from "vitest";
import { DataGrid, type GridColumnDef } from "../src";

type P = { id: string; name: string; age: number; ok: boolean };
const data: P[] = Array.from({ length: 5 }, (_, i) => ({ id: String(i), name: `n${i}`, age: i, ok: i % 2 === 0 }));
const columns: GridColumnDef<P>[] = [
  { accessorKey: "name", header: "Name", size: 120, meta: { editable: true } },
  { id: "grp", header: "Group", columns: [
    { accessorKey: "age", header: "Age", size: 80, meta: { filterType: "number" } },
    { accessorKey: "ok", header: "OK", size: 80, meta: { filterType: "boolean", editable: true, editor: "checkbox" } },
  ] },
];

async function violations(el: HTMLElement) {
  const res = await axe.run(el, {
    // jsdom has no layout/styles, so colour contrast cannot be evaluated here
    rules: { "color-contrast": { enabled: false } },
  });
  return res.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")})`);
}

describe("accessibility (axe)", () => {
  it("basic grid has no violations", async () => {
    const { container } = render(<DataGrid data={data} columns={columns} getRowId={(r) => r.id} />);
    expect(await violations(container)).toEqual([]);
  });

  it("fully featured grid has no violations", async () => {
    const { container } = render(
      <DataGrid data={data} columns={columns} getRowId={(r) => r.id} selection="multiple" filterable quickFilter columnChooser
        reorderableColumns rowDrag pagination csvExport pinnedTopRows={["0"]} pinnedBottomRows={["4"]} />,
    );
    expect(await violations(container)).toEqual([]);
  });

  it("spanning, full-width and grouped grids have no violations", async () => {
    const cols: GridColumnDef<P>[] = [
      { accessorKey: "ok", header: "OK", size: 80, spanRows: true },
      { accessorKey: "name", header: "Name", size: 120, spanColumns: ({ row }) => (row.original.id === "3" ? 2 : 1) } as GridColumnDef<P>,
      { accessorKey: "age", header: "Age", size: 80, meta: { aggregation: "sum" } },
    ];
    const sorted = [...data].sort((a, b) => Number(a.ok) - Number(b.ok));
    const a = render(<DataGrid data={sorted} columns={cols} getRowId={(r) => r.id} />);
    expect(await violations(a.container)).toEqual([]);
    const b = render(<DataGrid data={data} columns={cols} getRowId={(r) => r.id} fullWidthRows={{ when: (r) => r.id === "1", render: (r) => <span>{r.name}</span> }} />);
    expect(await violations(b.container)).toEqual([]);
    const c = render(<DataGrid data={data} columns={cols} getRowId={(r) => r.id} groupBy={["ok"]} />);
    expect(await violations(c.container)).toEqual([]);
  });

  it("column-virtualized wide grid has no violations", async () => {
    const wide: GridColumnDef<P>[] = Array.from({ length: 60 }, (_, i) => ({ id: `c${i}`, header: `C${i}`, size: 100, accessorFn: (r) => r.age + i }));
    const { container } = render(<DataGrid data={data} columns={wide} getRowId={(r) => r.id} />);
    expect(await violations(container)).toEqual([]);
  });
});
