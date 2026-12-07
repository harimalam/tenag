import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { DataGrid, type GridColumnDef } from "../src";
import { windowByPixels } from "../src/grid/colWindow";

type R = Record<string, number | string>;
const cols: GridColumnDef<R>[] = Array.from({ length: 500 }, (_, i) => ({ accessorKey: `c${i}`, header: `C${i}`, size: 100 }));
const data: R[] = Array.from({ length: 20 }, (_, r) => ({ id: String(r), ...Object.fromEntries(cols.map((_, i) => [`c${i}`, `${r}-${i}`])) }));

describe("windowByPixels", () => {
  const items = Array.from({ length: 10 }, (_, i) => i);
  it("slices by pixel range and keeps total width via pads", () => {
    const w = windowByPixels(items, () => 100, 250, 520);
    expect(w.items).toEqual([2, 3, 4, 5]);
    expect(w.leftPad).toBe(200);
    expect(w.rightPad).toBe(400);
  });
  it("returns everything for a huge window", () => {
    const w = windowByPixels(items, () => 100, -1000, 99999);
    expect(w.items.length).toBe(10);
    expect(w.leftPad + w.rightPad).toBe(0);
  });
});

describe("column virtualization", () => {
  it("renders far fewer than 500 columns", () => {
    render(<DataGrid data={data} columns={cols} getRowId={(r) => String(r.id)} />);
    const headers = screen.getAllByRole("columnheader");
    expect(headers.length).toBeGreaterThan(3);
    expect(headers.length).toBeLessThan(40);
  });
  it("renders all columns when disabled", () => {
    render(<DataGrid data={data.slice(0, 2)} columns={cols.slice(0, 60)} getRowId={(r) => String(r.id)} virtualizeColumns={false} />);
    expect(screen.getAllByRole("columnheader").length).toBe(60);
  });
});
