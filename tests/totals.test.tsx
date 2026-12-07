import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import axe from "axe-core";
import { DataGrid, type GridColumnDef } from "../src";

type R = { id: string; name: string; qty: number; price: number };
const data: R[] = [
  { id: "1", name: "apple", qty: 2, price: 10 },
  { id: "2", name: "pear", qty: 3, price: 20 },
  { id: "3", name: "plum", qty: 5, price: 30 },
];
const cols: GridColumnDef<R>[] = [
  { accessorKey: "name", header: "Name", size: 150 },
  { accessorKey: "qty", header: "Qty", size: 80, meta: { total: "sum" } },
  { accessorKey: "price", header: "Price", size: 100, meta: { total: "avg", totalFormat: (v: number) => `$${v.toFixed(1)}` } },
];
const base = { data, columns: cols, getRowId: (r: R) => r.id };
const totalRow = (c: HTMLElement, scope = "filtered") => [...c.querySelectorAll(`.tenag__row--total-${scope} [role="gridcell"]`)].map((x) => x.textContent);

describe("totals footer", () => {
  it("sums, averages, labels and formats", () => {
    const { container } = render(<DataGrid {...base} totals />);
    expect(totalRow(container)).toEqual(["Total", "10", "$20.0"]);
  });
  it("follows filters", async () => {
    const { container } = render(<DataGrid {...base} totals quickFilter />);
    fireEvent.change(screen.getByLabelText("Search…"), { target: { value: "pl" } });
    await waitFor(() => expect(totalRow(container)).toEqual(["Total", "7", "$20.0"]));
  });
  it("shows a selected-rows total once rows are ticked", () => {
    const { container } = render(<DataGrid {...base} totals selection="multiple" />);
    expect(container.querySelector(".tenag__row--total-selected")).toBeNull();
    fireEvent.click(screen.getAllByRole("checkbox")[1]!);
    expect(totalRow(container, "selected")).toEqual(["", "Selected", "2", "$10.0"]);
  });
  it("page scope and custom function and server values", () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ id: String(i), name: `n${i}`, qty: 1, price: 1 }));
    const c2: GridColumnDef<R>[] = [{ accessorKey: "name", header: "Name", size: 100 }, { accessorKey: "qty", header: "Qty", size: 80, meta: { total: (rows: R[]) => rows.length * 100 } }];
    const { container } = render(<DataGrid data={many} columns={c2} getRowId={(r) => r.id} pagination={{ pageSize: 10 }} totals={{ scopes: ["filtered", "page"], values: { qty: 999 } }} />);
    expect(totalRow(container, "filtered")).toEqual(["Total", "999"]);
    expect(totalRow(container, "page")).toEqual(["Page total", "1,000"]);
  });
  it("has no axe violations", async () => {
    const { container } = render(<DataGrid {...base} totals selection="multiple" />);
    const res = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(res.violations.map((v) => v.id)).toEqual([]);
  });
});
