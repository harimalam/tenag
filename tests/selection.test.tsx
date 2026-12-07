import { createRef } from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { DataGrid, type GridApi, type GridColumnDef } from "../src";

type P = { id: string; name: string };
const data: P[] = Array.from({ length: 5 }, (_, i) => ({ id: String(i), name: `n${i}` }));
const columns: GridColumnDef<P>[] = [{ accessorKey: "name", header: "Name", size: 120 }];

describe("row selection", () => {
  it("selects rows via checkboxes and reports ids", () => {
    const ref = createRef<GridApi>();
    render(<DataGrid ref={ref} data={data} columns={columns} getRowId={(r) => r.id} selection="multiple" />);
    const boxes = screen.getAllByLabelText("Select row");
    fireEvent.click(boxes[1]!);
    expect(ref.current!.getSelectedRowIds()).toEqual(["1"]);
    fireEvent.click(boxes[3]!, { shiftKey: true });
    expect(ref.current!.getSelectedRowIds().sort()).toEqual(["1", "2", "3"]);
  });

  it("select-all toggles everything", () => {
    const ref = createRef<GridApi>();
    render(<DataGrid ref={ref} data={data} columns={columns} getRowId={(r) => r.id} selection="multiple" />);
    fireEvent.click(screen.getByLabelText("Select all rows"));
    expect(ref.current!.getSelectedRowIds()).toHaveLength(5);
    act(() => ref.current!.selectAll(false));
    expect(ref.current!.getSelectedRowIds()).toHaveLength(0);
  });

  it("single mode has no select-all and keeps one row", () => {
    const ref = createRef<GridApi>();
    render(<DataGrid ref={ref} data={data} columns={columns} getRowId={(r) => r.id} selection="single" />);
    expect(screen.queryByLabelText("Select all rows")).toBeNull();
    const boxes = screen.getAllByLabelText("Select row");
    fireEvent.click(boxes[0]!);
    fireEvent.click(boxes[2]!);
    expect(ref.current!.getSelectedRowIds()).toEqual(["2"]);
  });

  it("applies rowClass and onRowClick", () => {
    const onRowClick = vi.fn();
    const { container } = render(
      <DataGrid data={data} columns={columns} rowClass={(r) => (r.id === "0" ? "hot" : undefined)} onRowClick={onRowClick} />,
    );
    expect(container.querySelector(".hot")).toBeTruthy();
    fireEvent.click(screen.getByText("n1"));
    expect(onRowClick.mock.calls[0]![0].id).toBe("1");
  });
});
