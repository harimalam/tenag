import { render, fireEvent } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { computeFlexSizes, collectLeaves } from "../src/grid/flex";
import { DataGrid, type GridColumnDef } from "../src";

const col = (id: string, o: Partial<{ size: number; flex: number; min: number; max: number }> = {}) => ({
  id, size: o.size ?? 100, flex: o.flex, min: o.min ?? 50, max: o.max ?? Infinity,
});
const sum = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);

describe("computeFlexSizes", () => {
  it("shares leftover width by weight and fills the container exactly", () => {
    const r = computeFlexSizes(1000, [col("a", { size: 200 }), col("b", { flex: 1 }), col("c", { flex: 3 })]);
    expect(r.b).toBe(200);
    expect(r.c).toBe(600);
    expect(r.a).toBeUndefined(); // fixed column keeps its own size
    expect(sum(r) + 200).toBe(1000);
  });

  it("clamps to min/max and re-distributes what is left", () => {
    const r = computeFlexSizes(1000, [col("a", { flex: 1, max: 100 }), col("b", { flex: 1 }), col("c", { flex: 1, min: 400 })]);
    expect(r.a).toBe(100);
    expect(r.c).toBe(400);
    expect(r.b).toBe(500);
  });

  it("keeps user-resized columns fixed", () => {
    const r = computeFlexSizes(1000, [col("a", { flex: 1 }), col("b", { flex: 1 })], { a: 300 });
    expect(r.a).toBeUndefined();
    expect(r.b).toBe(700);
  });

  it("falls back to minimums when there is no room", () => {
    const r = computeFlexSizes(200, [col("a", { size: 180 }), col("b", { flex: 1, min: 80 })]);
    expect(r.b).toBe(80);
  });

  it("returns nothing before the container is measured or without flex columns", () => {
    expect(computeFlexSizes(0, [col("a", { flex: 1 })])).toEqual({});
    expect(computeFlexSizes(500, [col("a")])).toEqual({});
  });

  it("odd widths never lose a pixel", () => {
    const r = computeFlexSizes(1001, [col("a", { flex: 1 }), col("b", { flex: 1 }), col("c", { flex: 1 })]);
    expect(sum(r)).toBe(1001);
  });
});

describe("collectLeaves", () => {
  it("flattens groups and reads meta", () => {
    const cols = [
      { accessorKey: "a", size: 90, meta: { flex: 2, minWidth: 70 } },
      { id: "g", header: "G", columns: [{ accessorKey: "b.c", size: 60 }] },
    ] as GridColumnDef<{ a: string; b: { c: string } }>[];
    const leaves = collectLeaves(cols);
    expect(leaves.map((l) => l.id)).toEqual(["a", "b_c"]);
    expect(leaves[0]).toMatchObject({ flex: 2, min: 70, size: 90 });
  });
});

describe("flex columns in the grid", () => {
  type P = { id: string; a: string; b: string; c: string };
  const data: P[] = [{ id: "1", a: "x", b: "y", c: "z" }];
  const columns: GridColumnDef<P>[] = [
    { accessorKey: "a", header: "A", size: 200 },
    { accessorKey: "b", header: "B", meta: { flex: 1 } },
    { accessorKey: "c", header: "C", meta: { flex: 2 } },
  ];
  const widths = (c: HTMLElement) => [...c.querySelectorAll(".tenag__hrow:first-child [role=columnheader]")].map((h) => parseInt((h as HTMLElement).style.width));

  it("fills the viewport (mock width 800) by weight", () => {
    const { container } = render(<DataGrid data={data} columns={columns} getRowId={(r) => r.id} />);
    const w = widths(container);
    expect(w[0]).toBe(200);
    expect(w[1]! + w[2]!).toBe(600);
    expect(w[2]!).toBe(w[1]! * 2);
  });

  it("a user-resized flex column turns fixed and the rest re-flows", () => {
    const { container, rerender } = render(<DataGrid data={data} columns={columns} getRowId={(r) => r.id} />);
    rerender(<DataGrid data={data} columns={columns} getRowId={(r) => r.id} state={{ columnSizing: { b: 100 } }} />);
    const w = widths(container);
    expect(w[1]).toBe(100);
    expect(w[2]).toBe(500);
    void fireEvent;
  });
});
