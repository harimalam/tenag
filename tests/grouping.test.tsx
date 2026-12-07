import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { DataGrid, type GridApi, type GridColumnDef } from "../src";

type R = { id: string; team: string; name: string; pts: number };
const data: R[] = [
  { id: "1", team: "A", name: "x", pts: 10 },
  { id: "2", team: "A", name: "y", pts: 20 },
  { id: "3", team: "B", name: "z", pts: 5 },
];
const cols: GridColumnDef<R>[] = [
  { accessorKey: "team", header: "Team", size: 150 },
  { accessorKey: "name", header: "Name", size: 100 },
  { accessorKey: "pts", header: "Pts", size: 80, meta: { aggregation: "sum" } },
];

describe("row grouping", () => {
  it("groups, aggregates, expands and collapses; CSV has leaves only", () => {
    let api: GridApi | null = null;
    const { container } = render(<DataGrid data={data} columns={cols} getRowId={(r) => r.id} groupBy={["team"]} ref={(a) => { api = a; }} />);
    const groups = container.querySelectorAll(".tenag__row--group");
    expect(groups.length).toBe(2);
    expect(groups[0]!.textContent).toContain("A");
    expect(groups[0]!.textContent).toContain("(2)");
    expect(groups[0]!.querySelector(".tenag__agg")?.textContent).toBe("30");
    expect(groups[1]!.querySelector(".tenag__agg")?.textContent).toBe("5");
    expect(container.querySelectorAll('[role="row"].tenag__row').length).toBe(2); // collapsed
    fireEvent.click(groups[0]!.querySelector(".tenag__chevron")!);
    expect(container.querySelectorAll('[role="row"].tenag__row').length).toBe(4);
    expect(api!.getCsv()).toBe("Team,Name,Pts\r\nA,x,10\r\nA,y,20\r\nB,z,5");
    api!.collapseAll();
  });
  it("keyboard: ArrowRight expands the focused group, ArrowLeft collapses", () => {
    const { container } = render(<DataGrid data={data} columns={cols} getRowId={(r) => r.id} groupBy={["team"]} />);
    const grid = screen.getByRole("grid");
    grid.focus();
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    fireEvent.keyDown(grid, { key: "ArrowRight" });
    expect(container.querySelectorAll('[role="row"].tenag__row').length).toBe(4);
    fireEvent.keyDown(grid, { key: "ArrowLeft" });
    expect(container.querySelectorAll('[role="row"].tenag__row').length).toBe(2);
  });
});
