import { createRef, useState } from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { DataGrid, type CellEditEvent, type GridApi, type GridColumnDef } from "../src";

type P = { id: string; name: string; age: number; ok: boolean };
const initial: P[] = [
  { id: "1", name: "Alice", age: 25, ok: true },
  { id: "2", name: "Bob", age: 40, ok: false },
  { id: "3", name: "Carol", age: 60, ok: true },
];
const columns: GridColumnDef<P>[] = [
  { accessorKey: "name", header: "Name", size: 120, meta: { editable: true, validate: (v: unknown) => (String(v).trim() === "" ? "Required" : null) } },
  { accessorKey: "age", header: "Age", size: 80, meta: { editable: true, editor: "number" } },
  { accessorKey: "ok", header: "OK", size: 60, meta: { editable: true, editor: "checkbox" } },
];

function Harness({ onEdit }: { onEdit?: (e: CellEditEvent<P>) => void }) {
  const [rows, setRows] = useState(initial);
  return (
    <DataGrid
      data={rows}
      columns={columns}
      getRowId={(r) => r.id}
      flashChanges
      cellTooltips
      onCellEdit={(e) => {
        onEdit?.(e);
        setRows((rs) => rs.map((r) => (r.id === e.rowId ? { ...r, [e.columnId]: e.newValue } : r)));
      }}
    />
  );
}
const grid = () => screen.getByRole("grid");
const key = (k: string, init: KeyboardEventInit = {}) => fireEvent.keyDown(grid(), { key: k, ...init });
const focused = (c: HTMLElement) => c.querySelector(".tenag__cell--focused")?.textContent;

describe("keyboard navigation", () => {
  it("moves with arrows, Home/End and Tab", () => {
    const { container } = render(<Harness />);
    key("ArrowDown");
    expect(focused(container)).toBe("Alice");
    key("ArrowRight");
    expect(focused(container)).toBe("25");
    key("ArrowDown");
    expect(focused(container)).toBe("40");
    key("Home");
    expect(focused(container)).toBe("Bob");
    key("Tab");
    expect(focused(container)).toBe("40");
    key("End", { ctrlKey: true });
    expect(container.querySelector(".tenag__cell--focused")!.getAttribute("role")).toBe("gridcell");
    expect(grid().getAttribute("aria-activedescendant")).toBeTruthy();
  });

  it("clicking a cell focuses it", () => {
    const { container } = render(<Harness />);
    fireEvent.mouseDown(screen.getByText("Carol"));
    expect(focused(container)).toBe("Carol");
  });
});

describe("inline editing", () => {
  it("Enter edits, Enter commits and moves down, Esc cancels", () => {
    const onEdit = vi.fn();
    const { container } = render(<Harness onEdit={onEdit} />);
    key("ArrowDown");
    key("Enter");
    const input = screen.getByLabelText("Name") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "Alicia" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onEdit).toHaveBeenCalledWith(expect.objectContaining({ rowId: "1", columnId: "name", oldValue: "Alice", newValue: "Alicia", source: "edit" }));
    expect(screen.getByText("Alicia")).toBeTruthy();
    expect(focused(container)).toBe("Bob");

    key("Enter");
    const i2 = screen.getByLabelText("Name") as HTMLInputElement;
    fireEvent.change(i2, { target: { value: "Zed" } });
    fireEvent.keyDown(i2, { key: "Escape" });
    expect(screen.queryByText("Zed")).toBeNull();
    expect(screen.getByText("Bob")).toBeTruthy();
  });

  it("typing a character starts editing with that character", () => {
    render(<Harness />);
    key("ArrowDown");
    key("x");
    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("x");
  });

  it("validation keeps the editor open with an error", () => {
    const onEdit = vi.fn();
    render(<Harness onEdit={onEdit} />);
    key("ArrowDown");
    key("Enter");
    const input = screen.getByLabelText("Name") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "  " } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onEdit).not.toHaveBeenCalled();
    expect(input.getAttribute("aria-invalid")).toBe("true");
  });

  it("number editor commits numbers; checkbox toggles directly", () => {
    const onEdit = vi.fn();
    render(<Harness onEdit={onEdit} />);
    key("ArrowDown"); key("ArrowRight");
    key("Enter");
    const input = screen.getByLabelText("Age") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "31" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onEdit).toHaveBeenLastCalledWith(expect.objectContaining({ columnId: "age", newValue: 31 }));
    fireEvent.click(screen.getAllByLabelText("OK")[1]!);
    expect(onEdit).toHaveBeenLastCalledWith(expect.objectContaining({ columnId: "ok", newValue: true }));
  });

  it("undo and redo replay edits through onCellEdit", () => {
    const onEdit = vi.fn();
    const ref = createRef<GridApi>();
    function H() {
      const [rows, setRows] = useState(initial);
      return <DataGrid ref={ref} data={rows} columns={columns} getRowId={(r) => r.id}
        onCellEdit={(e) => { onEdit(e); setRows((rs) => rs.map((r) => (r.id === e.rowId ? { ...r, [e.columnId]: e.newValue } : r))); }} />;
    }
    render(<H />);
    key("ArrowDown"); key("Enter");
    const input = screen.getByLabelText("Name") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "Q" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.getByText("Q")).toBeTruthy();
    act(() => ref.current!.undo());
    expect(onEdit).toHaveBeenLastCalledWith(expect.objectContaining({ newValue: "Alice", source: "undo" }));
    expect(screen.getByText("Alice")).toBeTruthy();
    act(() => ref.current!.redo());
    expect(onEdit).toHaveBeenLastCalledWith(expect.objectContaining({ newValue: "Q", source: "redo" }));
  });
});

describe("cell extras", () => {
  it("tooltips and flash-on-change", () => {
    const { container } = render(<Harness />);
    expect(container.querySelector('[title="Alice"]')).toBeTruthy();
    key("ArrowDown"); key("Enter");
    const input = screen.getByLabelText("Name") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "Zoe" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(container.querySelector(".tenag__cell--flash")?.textContent).toBe("Zoe");
  });
});

describe("cell ids", () => {
  it("stay unique when row and column ids contain separators", () => {
    type R = { id: string; c: string; "b-c": string };
    const cols: GridColumnDef<R>[] = [{ accessorKey: "c", header: "C", size: 60 }, { accessorKey: "b-c", header: "BC", size: 60 }];
    const { container } = render(<DataGrid data={[{ id: "a-b", c: "1", "b-c": "2" }, { id: "a", c: "3", "b-c": "4" }]} columns={cols} getRowId={(r) => r.id} />);
    const ids = [...container.querySelectorAll('[role="gridcell"]')].map((c) => c.id);
    expect(ids).toHaveLength(4);
    expect(new Set(ids).size).toBe(4);
  });
});
