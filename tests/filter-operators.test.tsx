import { createRef } from "react";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { DataGrid, type GridApi, type GridColumnDef } from "../src";

type P = { id: string; name: string; age: number; born: string };
const data: P[] = [
  { id: "1", name: "Alice", age: 25, born: "2000-01-05" },
  { id: "2", name: "Bob", age: 40, born: "1985-06-20" },
  { id: "3", name: "Carol", age: 60, born: "1965-06-20" },
];
const columns: GridColumnDef<P>[] = [
  { accessorKey: "name", header: "Name", size: 120 },
  { accessorKey: "age", header: "Age", size: 100, meta: { filterType: "number" } },
  { accessorKey: "born", header: "Born", size: 140, meta: { filterType: "date" } },
];
const names = (c: HTMLElement) => [...c.querySelectorAll(".tenag__body .tenag__row:not(.tenag__row--exit)")].map((r) => r.querySelector('[role="gridcell"]')!.textContent);

function setup() {
  const ref = createRef<GridApi>();
  const { container } = render(<DataGrid ref={ref} data={data} columns={columns} getRowId={(r) => r.id} height={400} filterable filterDebounce={0} />);
  return { ref, container };
}
const openPopup = (column: string) => {
  fireEvent.click(screen.getByRole("button", { name: new RegExp(`Filter operator: ${column}`) }));
  return screen.getByRole("dialog", { name: new RegExp(`Filter ${column}`) });
};
const pick = (select: HTMLElement, operator: RegExp) => {
  const option = within(select).getAllByRole("option").find((o) => operator.test(o.textContent ?? ""))!;
  fireEvent.change(select, { target: { value: (option as HTMLOptionElement).value } });
};
const chooseOperator = (column: string, operator: RegExp) => {
  const dialog = openPopup(column);
  pick(within(dialog).getByRole("combobox", { name: "Filter operator" }), operator);
  fireEvent.keyDown(dialog, { key: "Escape" });
};

describe("filter row operators", () => {
  it("shows no placeholder text and one operator button per filter", () => {
    const { container } = setup();
    expect(container.querySelectorAll(".tenag__frow input[placeholder]:not([placeholder=\"dd/mm/yyyy\"])").length).toBe(0);
    expect(screen.getAllByRole("button", { name: /Filter operator/ })).toHaveLength(3);
  });

  it("text columns start at 'contains' and keep a plain string value", async () => {
    const { container, ref } = setup();
    fireEvent.change(screen.getByLabelText(/Name/, { selector: "input" }), { target: { value: "ar" } });
    await waitFor(() => expect(names(container)).toEqual(["Carol"]));
    expect(ref.current!.getState().columnFilters).toEqual([{ id: "name", value: "ar" }]);
  });

  it("text operators: starts with and is blank", async () => {
    const { container } = setup();
    chooseOperator("Name", /starts with/);
    fireEvent.change(screen.getByLabelText(/Name/, { selector: "input" }), { target: { value: "b" } });
    await waitFor(() => expect(names(container)).toEqual(["Bob"]));
    chooseOperator("Name", /is blank/);
    await waitFor(() => expect(names(container)).toEqual([]));
  });

  it("number operators filter by the chosen comparison and store an object", async () => {
    const { container, ref } = setup();
    chooseOperator("Age", /greater than$/);
    fireEvent.change(screen.getByLabelText(/Age/, { selector: "input" }), { target: { value: "30" } });
    await waitFor(() => expect(names(container)).toEqual(["Bob", "Carol"]));
    expect(ref.current!.getState().columnFilters).toEqual([{ id: "age", value: { op: "gt", value: "30" } }]);
  });

  it("between takes two values", async () => {
    const { container } = setup();
    chooseOperator("Age", /between/);
    const [from, to] = screen.getAllByLabelText(/Age/, { selector: "input" });
    fireEvent.change(from!, { target: { value: "30" } });
    fireEvent.change(to!, { target: { value: "50" } });
    await waitFor(() => expect(names(container)).toEqual(["Bob"]));
  });

  it("date operators: before", async () => {
    const { container } = setup();
    chooseOperator("Born", /before/);
    fireEvent.change(screen.getByLabelText(/Born/, { selector: "input" }), { target: { value: "01/01/1990" } });
    await waitFor(() => expect(names(container)).toEqual(["Bob", "Carol"]));
  });

  it("the typed number syntax still works with the default operator, and clearing from outside resets the row", async () => {
    const { container, ref } = setup();
    fireEvent.change(screen.getByLabelText(/Age/, { selector: "input" }), { target: { value: ">30" } });
    await waitFor(() => expect(names(container)).toEqual(["Bob", "Carol"]));
    ref.current!.clearFilters();
    await waitFor(() => expect(names(container)).toEqual(["Alice", "Bob", "Carol"]));
    await waitFor(() => expect((screen.getByLabelText(/Age/, { selector: "input" }) as HTMLInputElement).value).toBe(""));
  });

  it("an empty toolbar is not rendered when only the filter row is on", () => {
    const { container } = setup();
    expect(container.querySelector(".tenag__toolbar")).toBeNull();
  });

  it("a second condition joins with AND or OR from the popup", async () => {
    const { container, ref } = setup();
    const dialog = openPopup("Age");
    pick(within(dialog).getByRole("combobox", { name: "Filter operator" }), /^greater than$/);
    fireEvent.change(within(dialog).getByLabelText("Filter operator: Value"), { target: { value: "30" } });
    // the second condition appears once the first has a value; AND is the default
    pick(await within(dialog).findByRole("combobox", { name: "Second condition" }), /^less than$/);
    fireEvent.change(within(dialog).getByLabelText("Second condition: Value"), { target: { value: "50" } });
    await waitFor(() => expect(names(container)).toEqual(["Bob"]));
    expect(ref.current!.getState().columnFilters).toEqual([
      { id: "age", value: { op: "gt", value: "30", join: "and", second: { op: "lt", value: "50" } } },
    ]);
    fireEvent.click(within(dialog).getByRole("radio", { name: "OR" }));
    await waitFor(() => expect(names(container)).toEqual(["Alice", "Bob", "Carol"]));
  });

  it("an empty second condition does not change the result, and Reset clears everything", async () => {
    const { container, ref } = setup();
    const dialog = openPopup("Name");
    fireEvent.change(within(dialog).getByLabelText("Filter operator: Value"), { target: { value: "b" } });
    fireEvent.click(await within(dialog).findByRole("radio", { name: "OR" }));
    await waitFor(() => expect(names(container)).toEqual(["Bob"]));
    fireEvent.click(within(dialog).getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(names(container)).toEqual(["Alice", "Bob", "Carol"]));
    expect(ref.current!.getState().columnFilters).toEqual([]);
  });

  it("keeps focus in the value input while typing in the popup", async () => {
    setup();
    const dialog = openPopup("Name");
    const input = within(dialog).getByLabelText("Filter operator: Value") as HTMLInputElement;
    input.focus();
    for (const v of ["a", "al", "ali"]) {
      fireEvent.change(input, { target: { value: v } });
      await waitFor(() => expect(screen.getByRole("dialog")).toBeTruthy());
      expect(document.activeElement).toBe(input);
    }
  });

  it("shows both conditions as text in the filter cell", async () => {
    setup();
    const dialog = openPopup("Name");
    pick(within(dialog).getByRole("combobox", { name: "Filter operator" }), /does not contain/);
    fireEvent.change(within(dialog).getByLabelText("Filter operator: Value"), { target: { value: "bo" } });
    pick(await within(dialog).findByRole("combobox", { name: "Second condition" }), /^contains$/);
    fireEvent.change(within(dialog).getByLabelText("Second condition: Value"), { target: { value: "ar" } });
    await waitFor(() => expect((screen.getByLabelText("Filter Name", { selector: "input" }) as HTMLInputElement).value).toBe("does not contain bo AND ar"));
  });

  it("date filters read and show dd/mm/yyyy, and store an ISO day", async () => {
    const { container, ref } = setup();
    const input = screen.getByLabelText(/Born/, { selector: "input" }) as HTMLInputElement;
    expect(input.type).toBe("text");
    fireEvent.change(input, { target: { value: "20061985" } });
    expect(input.value).toBe("20/06/1985"); // slashes are added as you type
    await waitFor(() => expect(names(container)).toEqual(["Bob"]));
    expect(ref.current!.getState().columnFilters).toEqual([{ id: "born", value: "1985-06-20" }]);
    fireEvent.change(input, { target: { value: "31/02/1985" } }); // not a real day: no filter
    await waitFor(() => expect(names(container)).toEqual(["Alice", "Bob", "Carol"]));
  });

  it("filterOperators={false} gives plain inputs without the operator button", async () => {
    const { container } = render(<DataGrid data={data} columns={columns} getRowId={(r) => r.id} height={400} filterable filterOperators={false} filterDebounce={0} />);
    expect(screen.queryAllByRole("button", { name: /Filter operator/ })).toHaveLength(0);
    fireEvent.change(screen.getByLabelText(/Name/, { selector: "input" }), { target: { value: "ar" } });
    await waitFor(() => expect(names(container)).toEqual(["Carol"]));
  });

  it("a column with enableColumnFilter: false has no filter; no filterable columns means no filter row", () => {
    const off = columns.map((c) => ({ ...c, enableColumnFilter: false }));
    const { container } = render(<DataGrid data={data} columns={off} getRowId={(r) => r.id} height={400} filterable />);
    expect(container.querySelector(".tenag__frow")).toBeNull();
    const some = render(<DataGrid data={data} columns={columns.map((c, i) => (i === 0 ? c : { ...c, enableColumnFilter: false }))} getRowId={(r) => r.id} height={400} filterable />);
    expect(some.container.querySelectorAll(".tenag__frow input").length).toBe(1);
  });

  it("clicking the funnel again closes the popup", () => {
    setup();
    const button = screen.getByRole("button", { name: /Filter operator: Name/ });
    fireEvent.mouseDown(button); fireEvent.click(button);
    expect(screen.queryByRole("dialog")).not.toBeNull();
    fireEvent.mouseDown(button); fireEvent.click(button); // press + click, like a real click
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.mouseDown(button); fireEvent.click(button);
    expect(screen.queryByRole("dialog")).not.toBeNull();
    fireEvent.mouseDown(document.body); // pressing elsewhere still closes it
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
