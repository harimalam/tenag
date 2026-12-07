import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { DataGrid, type GridColumnDef } from "../src";

type R = { id: string; name: string; section?: boolean };
const data: R[] = [
  { id: "1", name: "Fruit", section: true },
  { id: "2", name: "apple" },
  { id: "3", name: "pear" },
];
const cols: GridColumnDef<R>[] = [
  { accessorKey: "name", header: "Name", size: 150 },
  { accessorKey: "id", header: "Id", size: 80 },
];

describe("full-width rows", () => {
  const props = { data, columns: cols, getRowId: (r: R) => r.id, fullWidthRows: { when: (r: R) => !!r.section, render: (r: R) => <b>SECTION {r.name}</b>, height: 56 } };
  it("renders one colspan cell with custom content and height", () => {
    const { container } = render(<DataGrid {...props} />);
    const fw = container.querySelector(".tenag__fullwidth") as HTMLElement;
    expect(fw.textContent).toBe("SECTION Fruit");
    expect(fw.getAttribute("aria-colspan")).toBe("2");
    expect((fw.closest('[role="row"]') as HTMLElement).style.height).toBe("56px");
    expect(fw.closest('[role="row"]')!.querySelectorAll(".tenag__cell").length).toBe(0);
  });
  it("is excluded from CSV and keyboard focus lands on it", () => {
    let api: import("../src").GridApi | null = null;
    const { container } = render(<DataGrid {...props} ref={(a) => { api = a; }} />);
    expect(api!.getCsv()).toBe("Name,Id\r\napple,2\r\npear,3");
    const grid = screen.getByRole("grid");
    grid.focus();
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    expect(container.querySelector(".tenag__fullwidth.tenag__cell--focused")).toBeTruthy();
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    expect(container.querySelector(".tenag__fullwidth.tenag__cell--focused")).toBeNull();
  });
});
