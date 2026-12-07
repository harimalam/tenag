import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import axe from "axe-core";
import { DataGrid, type GridColumnDef } from "../src";

type R = { id: string; name: string; qty: number };
const data: R[] = [{ id: "1", name: "apple", qty: 2 }, { id: "2", name: "pear", qty: 3 }, { id: "3", name: "plum", qty: 5 }];
const cols: GridColumnDef<R>[] = [
  { accessorKey: "name", header: "Name", size: 150 },
  { accessorKey: "qty", header: "Qty", size: 80, meta: { totalFormat: (v: number) => `${v} pcs` } },
];
const base = { data, columns: cols, getRowId: (r: R) => r.id };

describe("status bar", () => {
  it("shows rows, filtered-of, selected and selected total", () => {
    const { container } = render(<DataGrid {...base} statusBar={{ selectedTotalColumn: "qty" }} selection="multiple" />);
    const bar = () => container.querySelector(".tenag__status")!.textContent;
    expect(bar()).toBe("Rows: 3");
    fireEvent.click(screen.getAllByRole("checkbox")[1]!);
    fireEvent.click(screen.getAllByRole("checkbox")[3]!);
    expect(bar()).toBe("Rows: 3Selected: 2Qty: 7 pcs");
  });
});

describe("context menu", () => {
  it("opens on right-click with default items, pins a row, and Escape closes", () => {
    const { container } = render(<DataGrid {...base} contextMenu />);
    fireEvent.contextMenu(screen.getByText("pear"), { clientX: 40, clientY: 40 });
    const menu = screen.getByRole("menu", { name: "Cell menu" });
    expect(within(menu).getAllByRole("menuitem").map((i) => i.textContent)).toEqual(["Copy", "Copy with headers", "Pin row to top", "Pin row to bottom", "Auto-size this column"]);
    fireEvent.click(within(menu).getByText("Pin row to top"));
    expect(screen.queryByRole("menu")).toBeNull();
    expect(container.querySelector(".tenag__pinned--top")!.textContent).toContain("pear");
    fireEvent.contextMenu(screen.getByText("apple"), { clientX: 10, clientY: 10 });
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
  });
  it("custom function can add items; arrow keys move between items", () => {
    const onSelect = vi.fn();
    render(<DataGrid {...base} contextMenu={({ defaultItems, value }) => [...defaultItems, { id: "x", label: `Custom ${value}`, onSelect, separator: true }]} />);
    fireEvent.contextMenu(screen.getByText("plum"), { clientX: 10, clientY: 10 });
    const menu = screen.getByRole("menu");
    const items = within(menu).getAllByRole("menuitem");
    expect(items.at(-1)!.textContent).toBe("Custom plum");
    items[0]!.focus();
    fireEvent.keyDown(menu, { key: "ArrowUp" });
    expect(document.activeElement).toBe(items.at(-1));
    fireEvent.click(items.at(-1)!);
    expect(onSelect).toHaveBeenCalled();
  });
  it("opens from the keyboard (Shift+F10) at the focused cell", () => {
    render(<DataGrid {...base} contextMenu />);
    const grid = screen.getByRole("grid");
    grid.focus();
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    fireEvent.keyDown(grid, { key: "F10", shiftKey: true });
    expect(screen.getByRole("menu")).toBeTruthy();
  });
});

describe("column menu", () => {
  it("sorts, pins and hides from the header menu", () => {
    const { container } = render(<DataGrid {...base} columnMenu />);
    fireEvent.click(screen.getByRole("button", { name: "Column menu: Qty" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Sort descending" }));
    const first = () => container.querySelector(".tenag__body .tenag__row [role=gridcell]")!.textContent;
    expect(first()).toBe("plum");
    fireEvent.click(screen.getByRole("button", { name: "Column menu: Qty" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Pin left" }));
    expect(container.querySelector(".tenag__region--start")!.textContent).toContain("Qty");
    fireEvent.click(screen.getByRole("button", { name: "Column menu: Name" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Hide column" }));
    expect(screen.queryByRole("columnheader", { name: /Name/ })).toBeNull();
  });
  it("has no axe violations with all menus enabled and open", async () => {
    const { container } = render(<DataGrid {...base} columnMenu contextMenu statusBar />);
    fireEvent.click(screen.getByRole("button", { name: "Column menu: Qty" }));
    const res = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join("|")}`)).toEqual([]);
  });
});
