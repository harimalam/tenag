import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { DataGrid, rowActionsColumn, type GridColumnDef } from "../src";

type R = { id: string; name: string };
const data: R[] = [{ id: "1", name: "Ada" }, { id: "2", name: "Bob" }];

describe("rowActionsColumn", () => {
  it("opens a menu per row, runs the action with that row,", () => {
    const edit = vi.fn();
    const columns: GridColumnDef<R>[] = [
      { accessorKey: "name", header: "Name", size: 120 },
      rowActionsColumn<R>({ items: (r) => [{ id: "edit", label: `Edit ${r.name}`, onSelect: () => edit(r.id) }], label: (r) => `Actions for ${r.name}` }),
    ];
    render(<DataGrid data={data} columns={columns} getRowId={(r) => r.id} />);
    fireEvent.click(screen.getByRole("button", { name: "Actions for Bob" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Edit Bob" }));
    expect(edit).toHaveBeenCalledWith("2");
    expect(screen.queryByRole("menu")).toBeNull();
  });
  it("renders no button for a row with no items", () => {
    const columns: GridColumnDef<R>[] = [
      { accessorKey: "name", header: "Name", size: 120 },
      rowActionsColumn<R>({ items: (r) => (r.id === "1" ? [] : [{ id: "x", label: "X", onSelect: () => {} }]) }),
    ];
    render(<DataGrid data={data} columns={columns} getRowId={(r) => r.id} />);
    expect(screen.getAllByRole("button", { name: "Row actions" })).toHaveLength(1);
  });
});
