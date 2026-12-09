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

describe("selection switched after mount", () => {
  const startRegion = (c: HTMLElement) => c.querySelector(".tenag__body .tenag__row .tenag__region--start");

  it("pins the checkbox column when selection is turned on later", () => {
    const { container, rerender } = render(<DataGrid data={data} columns={columns} getRowId={(r) => r.id} />);
    expect(startRegion(container)).toBeNull();
    rerender(<DataGrid data={data} columns={columns} getRowId={(r) => r.id} selection="multiple" />);
    expect(startRegion(container)?.querySelector('[aria-label="Select row"]')).toBeTruthy();
  });

  it("keeps the checkbox column pinned when columnPinning is controlled without it", () => {
    const { container } = render(
      <DataGrid data={data} columns={columns} getRowId={(r) => r.id} selection="multiple" state={{ columnPinning: { start: [], end: [] } }} />,
    );
    expect(startRegion(container)?.querySelector('[aria-label="Select row"]')).toBeTruthy();
  });

  it("drops the selection when selection is turned off, and extra rows when it becomes single", () => {
    const ref = createRef<GridApi>();
    const grid = (selection?: "single" | "multiple") => <DataGrid ref={ref} data={data} columns={columns} getRowId={(r) => r.id} selection={selection} />;
    const { rerender } = render(grid("multiple"));
    act(() => ref.current!.selectAll(true));
    rerender(grid("single"));
    expect(ref.current!.getSelectedRowIds()).toEqual([]);
    fireEvent.click(screen.getAllByLabelText("Select row")[2]!);
    rerender(grid(undefined));
    expect(ref.current!.getSelectedRowIds()).toEqual([]);
  });
});
