import { createRef } from "react";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { DataGrid, matchNumber, type GridApi, type GridColumnDef } from "../src";

type P = { id: string; name: string; age: number; active: boolean; born: string };
const data: P[] = [
  { id: "1", name: "Alice", age: 25, active: true, born: "2000-01-05" },
  { id: "2", name: "Bob", age: 40, active: false, born: "1985-06-20" },
  { id: "3", name: "Carol", age: 60, active: true, born: "1965-06-20" },
];
const columns: GridColumnDef<P>[] = [
  { accessorKey: "name", header: "Name", size: 120 },
  { accessorKey: "age", header: "Age", size: 80, meta: { filterType: "number" } },
  { accessorKey: "active", header: "Active", size: 80, meta: { filterType: "boolean" } },
  { accessorKey: "born", header: "Born", size: 120, meta: { filterType: "date" } },
];
const names = (c: HTMLElement) => [...c.querySelectorAll(".tenag__body .tenag__row:not(.tenag__row--exit)")].map((r) => r.querySelector('[role="gridcell"]')!.textContent);
const base = { data, columns, getRowId: (r: P) => r.id, filterDebounce: 0 };

describe("matchNumber", () => {
  it("parses operators and ranges", () => {
    expect(matchNumber(30, ">25")).toBe(true);
    expect(matchNumber(30, "<=30")).toBe(true);
    expect(matchNumber(30, "!=30")).toBe(false);
    expect(matchNumber(30, "10-20")).toBe(false);
    expect(matchNumber(15, "10-20")).toBe(true);
    expect(matchNumber(5, ">")).toBe(true);
  });
});

describe("filters", () => {
  it("filters text, number, boolean and date columns", async () => {
    const { container } = render(<DataGrid {...base} filterable />);
    fireEvent.change(screen.getByLabelText("Filter Name"), { target: { value: "ob" } });
    await waitFor(() => expect(names(container)).toEqual(["Bob"]));
    fireEvent.change(screen.getByLabelText("Filter Name"), { target: { value: "" } });
    await waitFor(() => expect(names(container)).toHaveLength(3));
    fireEvent.change(screen.getByLabelText("Filter Age"), { target: { value: ">30" } });
    await waitFor(() => expect(names(container)).toEqual(["Bob", "Carol"]));
    fireEvent.change(screen.getByLabelText("Filter Active"), { target: { value: "true" } });
    await waitFor(() => expect(names(container)).toEqual(["Carol"]));
    fireEvent.change(screen.getByLabelText("Filter Age"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Filter Active"), { target: { value: "" } });
    await waitFor(() => expect(names(container)).toHaveLength(3));
    fireEvent.change(screen.getByLabelText("Filter Born"), { target: { value: "1985-06-20" } });
    await waitFor(() => expect(names(container)).toEqual(["Bob"]));
  });

  it("quick filter searches across columns and clear resets", async () => {
    const { container } = render(<DataGrid {...base} quickFilter filterable />);
    fireEvent.change(screen.getByLabelText("Search…"), { target: { value: "carol" } });
    await waitFor(() => expect(names(container)).toEqual(["Carol"]));
    fireEvent.click(screen.getByText("Clear filters"));
    await waitFor(() => expect(names(container)).toHaveLength(3));
  });

  it("external filter pre-filters rows", () => {
    const { container } = render(<DataGrid {...base} externalFilter={(r) => r.age < 50} />);
    expect(names(container)).toEqual(["Alice", "Bob"]);
  });
});

describe("pagination", () => {
  const many = Array.from({ length: 25 }, (_, i) => ({ id: String(i), name: `n${i}`, age: i, active: true, born: "2000-01-01" }));
  it("pages client-side", () => {
    const { container } = render(<DataGrid {...base} data={many} pagination={{ pageSize: 10 }} />);
    expect(names(container)).toHaveLength(10);
    expect(screen.getByText("1–10 of 25")).toBeTruthy();
    fireEvent.click(screen.getByLabelText("Next page"));
    expect(screen.getByText("11–20 of 25")).toBeTruthy();
    fireEvent.click(screen.getByLabelText("Last page"));
    expect(names(container)).toHaveLength(5);
  });

  it("server mode reports state and trusts provided rows + rowCount", () => {
    const onStateChange = vi.fn();
    const ref = createRef<GridApi>();
    const { container } = render(
      <DataGrid ref={ref} {...base} data={many.slice(0, 10)} serverSide rowCount={25} pagination={{ pageSize: 10 }} onStateChange={onStateChange} />,
    );
    expect(screen.getByText("1–10 of 25")).toBeTruthy();
    fireEvent.click(screen.getByLabelText("Next page"));
    expect(onStateChange.mock.calls.at(-1)![0].pagination.pageIndex).toBe(1);
    // server sort does not reorder locally
    fireEvent.click(screen.getByText("Name"));
    expect(names(container)[0]).toBe("n0");
    act(() => ref.current!.clearFilters());
  });
});
