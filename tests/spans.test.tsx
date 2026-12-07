import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { DataGrid, type GridColumnDef } from "../src";

type R = { id: string; region: string; name: string; total?: boolean };
const data: R[] = [
  { id: "1", region: "EU", name: "a" },
  { id: "2", region: "EU", name: "b" },
  { id: "3", region: "EU", name: "c" },
  { id: "4", region: "US", name: "d" },
  { id: "5", region: "US", name: "total", total: true },
];
const cols: GridColumnDef<R>[] = [
  { accessorKey: "region", header: "Region", size: 100, spanRows: true },
  { accessorKey: "name", header: "Name", size: 150, spanColumns: ({ row }) => (row.original.total ? 2 : 1) } as GridColumnDef<R>,
  { accessorKey: "id", header: "Id", size: 60 },
];

describe("cell spanning", () => {
  it("merges equal adjacent values: anchor is tall, covered cells are placeholders", () => {
    const { container } = render(<DataGrid data={data} columns={cols} getRowId={(r) => r.id} rowHeight={40} />);
    const merged = container.querySelectorAll(".tenag__cell--merged");
    expect(merged.length).toBe(2);
    expect((merged[0] as HTMLElement).style.height).toBe("120px");
    expect((merged[1] as HTMLElement).style.height).toBe("80px");
    expect(merged[0]!.getAttribute("aria-rowspan")).toBe("3");
    expect(container.querySelectorAll(".tenag__cell--covered").length).toBe(3);
  });
  it("column span widens the cell and drops the covered one", () => {
    const { container } = render(<DataGrid data={data} columns={cols} getRowId={(r) => r.id} />);
    const last = container.querySelectorAll('[role="row"]')[5]!;
    const cells = last.querySelectorAll('[role="gridcell"]');
    const wide = [...cells].find((c) => c.textContent === "total") as HTMLElement;
    expect(wide.style.width).toBe("210px");
    expect(wide.getAttribute("aria-colspan")).toBe("2");
  });
  it("arrow down from a merged cell jumps past the whole span", () => {
    const { container } = render(<DataGrid data={data} columns={cols} getRowId={(r) => r.id} />);
    const grid = screen.getByRole("grid");
    fireEvent.mouseDown(within(grid).getAllByText("EU")[0]!);
    grid.focus();
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    expect(container.querySelector(".tenag__cell--focused")?.textContent).toBe("US");
    fireEvent.keyDown(grid, { key: "ArrowUp" });
    expect(container.querySelector(".tenag__cell--focused")?.textContent).toBe("EU");
  });
});
