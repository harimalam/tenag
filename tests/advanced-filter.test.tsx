import { describe, expect, it } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import axe from "axe-core";
import { DataGrid, type GridApi, type GridColumnDef } from "../src";
import { evalGroup, evalCondition, type AdvGroup } from "../src/grid/advanced";

type R = { id: string; name: string; qty: number; city: string; ok: boolean };
const data: R[] = [
  { id: "1", name: "apple", qty: 2, city: "Pune", ok: true },
  { id: "2", name: "pear", qty: 8, city: "Oslo", ok: false },
  { id: "3", name: "plum", qty: 5, city: "Pune", ok: true },
  { id: "4", name: "kiwi", qty: 9, city: "Oslo", ok: true },
];
const cols: GridColumnDef<R>[] = [
  { accessorKey: "name", header: "Name", size: 120 },
  { accessorKey: "qty", header: "Qty", size: 80, meta: { filterType: "number" } },
  { accessorKey: "city", header: "City", size: 100 },
  { accessorKey: "ok", header: "OK", size: 60, meta: { filterType: "boolean" } },
];
const base = { data, columns: cols, getRowId: (r: R) => r.id };
const names = (c: HTMLElement) => [...c.querySelectorAll(".tenag__body .tenag__row:not(.tenag__row--exit)")].map((r) => r.querySelector('[role="gridcell"]')!.textContent!.replace(/[▸▾]/g, "").trim());

describe("advanced filter logic", () => {
  it("evaluates operators by type", () => {
    expect(evalCondition({ type: "cond", column: "q", op: "between", value: "3", value2: "6" }, 5, "number")).toBe(true);
    expect(evalCondition({ type: "cond", column: "q", op: "gt", value: "5" }, 5, "number")).toBe(false);
    expect(evalCondition({ type: "cond", column: "n", op: "startsWith", value: "AP" }, "apple", "text")).toBe(true);
    expect(evalCondition({ type: "cond", column: "n", op: "blank" }, "", "text")).toBe(true);
    expect(evalCondition({ type: "cond", column: "d", op: "before", value: "2024-02-01" }, "2024-01-15", "date")).toBe(true);
    expect(evalCondition({ type: "cond", column: "n", op: "contains", value: "" }, "x", "text")).toBe(true); // unfinished = no filter
  });
  it("nests AND / OR", () => {
    const g: AdvGroup = { type: "group", join: "and", items: [
      { type: "cond", column: "city", op: "equals", value: "pune" },
      { type: "group", join: "or", items: [{ type: "cond", column: "qty", op: "lt", value: "3" }, { type: "cond", column: "qty", op: "gt", value: "7" }] },
    ] };
    const row = (r: R) => evalGroup(g, (c) => r[c as keyof R], (c) => (c === "qty" ? "number" : "text"));
    expect(data.filter(row).map((r) => r.name)).toEqual(["apple"]);
  });
});

describe("advanced filter UI", () => {
  it("builds a condition, filters live, and clear filters resets it", () => {
    const { container } = render(<DataGrid {...base} advancedFilter />);
    fireEvent.click(screen.getByRole("button", { name: "Advanced filter" }));
    const dlg = screen.getByRole("dialog");
    fireEvent.click(within(dlg).getByText("+ Condition"));
    fireEvent.change(within(dlg).getByLabelText("Column"), { target: { value: "qty" } });
    fireEvent.change(within(dlg).getByLabelText("Operator"), { target: { value: "gt" } });
    fireEvent.change(within(dlg).getByLabelText("Value"), { target: { value: "4" } });
    expect(names(container)).toEqual(["pear", "plum", "kiwi"]);
    // second condition with OR-group semantics
    fireEvent.click(within(dlg).getByText("+ Condition"));
    const colSelects = within(dlg).getAllByLabelText("Column");
    fireEvent.change(colSelects[1]!, { target: { value: "city" } });
    fireEvent.change(within(dlg).getAllByLabelText("Value")[1]!, { target: { value: "oslo" } });
    expect(names(container)).toEqual(["pear", "kiwi"]); // qty > 4 AND city equals/contains oslo
    fireEvent.change(within(dlg).getByLabelText("Match"), { target: { value: "or" } });
    expect(names(container).length).toBeGreaterThan(2);
    fireEvent.click(within(dlg).getByText("Clear"));
    expect(names(container)).toHaveLength(4);
  });
  it("no axe violations with the panel open", async () => {
    const { container } = render(<DataGrid {...base} advancedFilter groupPanel />);
    fireEvent.click(screen.getByRole("button", { name: "Advanced filter" }));
    const res = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join("|")}`)).toEqual([]);
  });
});

describe("group panel", () => {
  it("adds, reorders and removes group columns", () => {
    let api: GridApi | null = null;
    const { container } = render(<DataGrid {...base} groupPanel ref={(a) => { api = a; }} />);
    fireEvent.change(screen.getByLabelText("Add column…"), { target: { value: "city" } });
    expect(api!.getState().grouping).toEqual(["city"]);
    expect(container.querySelectorAll(".tenag__row--group")).toHaveLength(2);
    fireEvent.change(screen.getByLabelText("Add column…"), { target: { value: "name" } });
    expect(api!.getState().grouping).toEqual(["city", "name"]);
    fireEvent.click(screen.getByRole("button", { name: "Move City later" }));
    expect(api!.getState().grouping).toEqual(["name", "city"]);
    fireEvent.click(screen.getByRole("button", { name: "Remove grouping by Name" }));
    act(() => {});
    expect(api!.getState().grouping).toEqual(["city"]);
  });
});
