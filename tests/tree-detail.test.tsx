import { describe, expect, it } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { DataGrid, type GridApi, type GridColumnDef } from "../src";

type N = { id: string; name: string; size: number; children?: N[] };
const tree: N[] = [
  { id: "a", name: "docs", size: 0, children: [{ id: "a1", name: "readme", size: 3 }, { id: "a2", name: "guide", size: 5, children: [{ id: "a21", name: "intro", size: 1 }] }] },
  { id: "b", name: "src", size: 0 },
];
const cols: GridColumnDef<N>[] = [{ accessorKey: "name", header: "Name", size: 200 }, { accessorKey: "size", header: "Size", size: 80 }];
const tprops = { data: tree, columns: cols, getRowId: (r: N) => r.id, getSubRows: (r: N) => r.children };
const names = (c: HTMLElement) => [...c.querySelectorAll(".tenag__body .tenag__row:not(.tenag__row--exit):not(.tenag__row--detail)")].map((r) => r.querySelector('[role="gridcell"]')!.textContent!.replace(/[▸▾]/g, "").trim());

describe("tree data", () => {
  it("shows parents collapsed, expands with the chevron, indents children", () => {
    const { container } = render(<DataGrid {...tprops} />);
    expect(names(container)).toEqual(["docs", "src"]);
    fireEvent.click(container.querySelector(".tenag__chevron[aria-label='Expand row']")!);
    expect(names(container)).toEqual(["docs", "readme", "guide", "src"]);
    const readmeIndent = (container.querySelectorAll(".tenag__body .tenag__row")[1]!.querySelector(".tenag__group") as HTMLElement).style.paddingInlineStart;
    expect(readmeIndent).toBe("16px");
  });
  it("keyboard ArrowRight / ArrowLeft open and close; expandAll opens every level; CSV includes children", () => {
    let api: GridApi | null = null;
    const { container } = render(<DataGrid {...tprops} ref={(a) => { api = a; }} />);
    const grid = screen.getByRole("grid");
    grid.focus();
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    fireEvent.keyDown(grid, { key: "ArrowRight" });
    expect(names(container)).toEqual(["docs", "readme", "guide", "src"]);
    fireEvent.keyDown(grid, { key: "ArrowLeft" });
    expect(names(container)).toEqual(["docs", "src"]);
    act(() => api!.expandAll());
    expect(names(container)).toEqual(["docs", "readme", "guide", "intro", "src"]);
    expect(api!.getCsv().split("\r\n")).toHaveLength(6);
  });
});

describe("master/detail", () => {
  const rows = [{ id: "1", name: "Order 1", size: 1 }, { id: "2", name: "Order 2", size: 2 }];
  const dprops = { data: rows, columns: cols, getRowId: (r: N) => r.id, masterDetail: { render: (r: N) => <div data-testid="detail">Lines of {r.name}</div>, height: 120 } };
  it("opens a detail panel under the row and closes it again", () => {
    const { container } = render(<DataGrid {...dprops} />);
    expect(screen.queryByTestId("detail")).toBeNull();
    fireEvent.click(container.querySelectorAll(".tenag__chevron")[0]!);
    expect(screen.getByTestId("detail").textContent).toBe("Lines of Order 1");
    const detailRow = container.querySelector(".tenag__row--detail") as HTMLElement;
    expect(detailRow.style.height).toBe("120px");
    // the detail sits between row 1 and row 2
    const order = [...container.querySelectorAll(".tenag__body > [role=row]")].map((r) => r.className.includes("detail") ? "detail" : r.querySelector('[role=gridcell]')!.textContent!.replace(/[▸▾]/g, "").trim());
    expect(order).toEqual(["Order 1", "detail", "Order 2"]);
    fireEvent.click(container.querySelectorAll(".tenag__chevron")[0]!);
    expect(screen.queryByTestId("detail")).toBeNull();
  });
  it("keyboard navigation skips the detail row; axe clean", async () => {
    const { container } = render(<DataGrid {...dprops} defaultExpanded />);
    const grid = screen.getByRole("grid");
    grid.focus();
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    expect(container.querySelector(".tenag__cell--focused")!.textContent).toContain("Order 2");
    const res = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(res.violations.map((v) => v.id)).toEqual([]);
  });
});
