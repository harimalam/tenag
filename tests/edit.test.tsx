import { fireEvent, render, renderHook, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { DataGrid, applyCellEdit, type CellEditEvent, type GridColumnDef } from "../src";
import { emptyCellValue, parseCellText } from "../src/grid/edit";
import { updateCachedRow, useOptimisticCellEdit } from "../src/query";

type Person = { id: string; name: string; address: { city: string; zip: string } };
const people: Person[] = [
  { id: "1", name: "Asha", address: { city: "Pune", zip: "411001" } },
  { id: "2", name: "Ben", address: { city: "Oslo", zip: "0150" } },
];
const getId = (p: Person) => p.id;

const edit = (over: Partial<CellEditEvent<Person>>): CellEditEvent<Person> => ({
  rowId: "1", columnId: "address_city", field: "address.city", oldValue: "Pune", newValue: "Mumbai", row: people[0]!, source: "edit", ...over,
});

describe("applyCellEdit", () => {
  it("writes a nested accessorKey path and leaves the original row alone", () => {
    const next = applyCellEdit(people[0]!, edit({}));
    expect(next).toEqual({ id: "1", name: "Asha", address: { city: "Mumbai", zip: "411001" } });
    expect(people[0]!.address.city).toBe("Pune");
    expect(next).not.toHaveProperty("address_city");
  });
  it("refuses columns without an accessorKey and prototype paths", () => {
    expect(() => applyCellEdit(people[0]!, edit({ field: undefined, columnId: "full" }))).toThrow(/column "full" has no accessorKey/);
    expect(() => applyCellEdit(people[0]!, edit({ field: "__proto__.polluted" }))).toThrow(/not a valid field path/);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});

describe("cell edit events", () => {
  it("carry the column's accessorKey as field", () => {
    const onCellEdit = vi.fn();
    const columns: GridColumnDef<Person>[] = [
      { accessorKey: "address.city", header: "City", size: 120, meta: { editable: true } },
      { id: "label", accessorFn: (p) => p.name.toUpperCase(), header: "Label", size: 120, meta: { editable: true } },
    ];
    const { container } = render(<DataGrid data={people} columns={columns} getRowId={getId} onCellEdit={onCellEdit} />);
    const grid = container.querySelector('[role="grid"]')!;
    const commit = (value: string) => {
      fireEvent.keyDown(grid, { key: "Enter" });
      const input = container.querySelector("input.tenag__editor") as HTMLInputElement;
      fireEvent.change(input, { target: { value } });
      fireEvent.keyDown(input, { key: "Tab" });
    };
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    commit("Mumbai");
    expect(onCellEdit.mock.calls[0]![0]).toMatchObject({ columnId: "address_city", field: "address.city", newValue: "Mumbai" });
    commit("X");
    expect(onCellEdit.mock.calls[1]![0]).toMatchObject({ columnId: "label", field: undefined });
  });
});

describe("updateCachedRow", () => {
  it("writes only the queries that hold the row", () => {
    const client = new QueryClient();
    client.setQueryData(["people", "page-1"], { rows: [people[0]!], rowCount: 2 });
    client.setQueryData(["people", "page-2"], { rows: [people[1]!], rowCount: 2 });
    client.setQueryData(["people", "infinite"], { pages: [{ rows: [people[0]!], rowCount: 2 }, { rows: [people[1]!], rowCount: 2 }], pageParams: [0, 1] });
    const page2 = client.getQueryData(["people", "page-2"]);
    const stamp = client.getQueryState(["people", "page-2"])!.dataUpdatedAt;
    updateCachedRow<Person>(client, ["people"], "1", getId, (p) => ({ ...p, name: "Asha K" }));
    expect((client.getQueryData(["people", "page-1"]) as { rows: Person[] }).rows[0]!.name).toBe("Asha K");
    const infinite = client.getQueryData(["people", "infinite"]) as { pages: { rows: Person[] }[] };
    expect(infinite.pages[0]!.rows[0]!.name).toBe("Asha K");
    expect(infinite.pages[1]!.rows[0]).toBe(people[1]);
    expect(client.getQueryData(["people", "page-2"])).toBe(page2);
    expect(client.getQueryState(["people", "page-2"])!.dataUpdatedAt).toBe(stamp);
  });
});

describe("useOptimisticCellEdit", () => {
  const setup = (mutationFn: (e: CellEditEvent<Person>) => Promise<unknown>) => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    client.setQueryData(["people", "page-1"], { rows: people, rowCount: 2 });
    const { result } = renderHook(() => useOptimisticCellEdit<Person>({ queryKey: ["people"], getRowId: getId, mutationFn, invalidate: false }), {
      wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
    });
    const cached = () => (client.getQueryData(["people", "page-1"]) as { rows: Person[] }).rows;
    const settled = () => waitFor(() => expect(client.isMutating()).toBe(0));
    return { result, cached, settled };
  };

  it("updates a nested field in the cache", async () => {
    const { result, cached } = setup(async () => ({}));
    act(() => result.current.onCellEdit(edit({})));
    await waitFor(() => expect(cached()[0]!.address.city).toBe("Mumbai"));
    expect(cached()[0]).not.toHaveProperty("address_city");
  });

  it("warns once per column that has no accessorKey, and still saves every edit", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    onTestFinished(() => warn.mockRestore());
    const mutationFn = vi.fn(async () => ({}));
    const { result, cached, settled } = setup(mutationFn);
    for (const rowId of ["1", "2", "1"]) act(() => result.current.onCellEdit(edit({ rowId, columnId: "label", field: undefined })));
    await settled();
    expect(mutationFn).toHaveBeenCalledTimes(3);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(cached()).toEqual(people);
  });

  it("rolls back only the failed cell, keeping edits made meanwhile", async () => {
    let fail!: (e: Error) => void;
    const { result, cached, settled } = setup((e) => (e.rowId === "1" ? new Promise((_, reject) => { fail = reject; }) : Promise.resolve({})));
    act(() => result.current.onCellEdit(edit({})));
    await waitFor(() => expect(cached()[0]!.address.city).toBe("Mumbai"));
    act(() => result.current.onCellEdit(edit({ rowId: "2", row: people[1]!, oldValue: "Oslo", newValue: "Bergen" })));
    await waitFor(() => expect(cached()[1]!.address.city).toBe("Bergen"));
    await act(async () => fail(new Error("save failed")));
    await settled();
    expect(cached()[0]!.address.city).toBe("Pune");
    expect(cached()[1]!.address.city).toBe("Bergen");
  });

  it("does not undo a newer edit of the same cell when an older save fails", async () => {
    const rejects: ((e: Error) => void)[] = [];
    const { result, cached, settled } = setup((e) => (e.newValue === "Mumbai" ? new Promise((_, reject) => { rejects.push(reject); }) : Promise.resolve({})));
    act(() => result.current.onCellEdit(edit({})));
    await waitFor(() => expect(cached()[0]!.address.city).toBe("Mumbai"));
    act(() => result.current.onCellEdit(edit({ oldValue: "Mumbai", newValue: "Delhi" })));
    await waitFor(() => expect(cached()[0]!.address.city).toBe("Delhi"));
    await act(async () => rejects[0]!(new Error("save failed")));
    await settled();
    expect(cached()[0]!.address.city).toBe("Delhi");
  });
});

describe("pasted text", () => {
  it("takes the type of the column's editor and rejects what the editor would refuse", () => {
    expect(parseCellText({ editor: "number" }, " 42 ", {})).toEqual({ ok: true, value: 42 });
    expect(parseCellText({ editor: "number" }, "abc", {})).toEqual({ ok: false });
    expect(parseCellText({ editor: "number" }, "", {})).toEqual({ ok: true, value: null });
    expect(parseCellText({ editor: "date" }, "2024-01-02", {})).toEqual({ ok: true, value: "2024-01-02" });
    expect(parseCellText({ editor: "date" }, "someday", {})).toEqual({ ok: false });
    expect(parseCellText({ editor: "checkbox" }, "Yes", {})).toEqual({ ok: true, value: true });
    const select = { editor: "select" as const, options: ["Lead", { label: "Closed won", value: "won" }] };
    expect(parseCellText(select, "Closed won", {})).toEqual({ ok: true, value: "won" });
    expect(parseCellText(select, "Maybe", {})).toEqual({ ok: false });
    expect(parseCellText({ validate: (v) => (v === "" ? "Required" : null) }, "", {})).toEqual({ ok: false });
    expect(parseCellText({}, "  spaced  ", {})).toEqual({ ok: true, value: "  spaced  " });
  });
  it("accepts only finite decimal numbers", () => {
    for (const ok of ["1.5", "-2", "+3", ".5", "1e3", "2E-2"]) expect(parseCellText({ editor: "number" }, ok, {})).toEqual({ ok: true, value: Number(ok) });
    for (const bad of ["Infinity", "-Infinity", "1e400", "0x10", "0b11", "1,000", "1.2.3", "NaN"]) expect(parseCellText({ editor: "number" }, bad, {})).toEqual({ ok: false });
  });
  it("rejects checkbox text that is neither true nor false", () => {
    for (const t of ["true", "YES", "1"]) expect(parseCellText({ editor: "checkbox" }, t, {})).toEqual({ ok: true, value: true });
    for (const t of ["false", "No", "0", ""]) expect(parseCellText({ editor: "checkbox" }, t, {})).toEqual({ ok: true, value: false });
    for (const t of ["maybe", "y", "2"]) expect(parseCellText({ editor: "checkbox" }, t, {})).toEqual({ ok: false });
  });
  it("reads ISO days only, dropping a time after the day", () => {
    expect(parseCellText({ editor: "date" }, "2024-01-02 09:30", {})).toEqual({ ok: true, value: "2024-01-02" });
    expect(parseCellText({ editor: "date" }, "2024-01-02T23:30:00-05:00", {})).toEqual({ ok: true, value: "2024-01-02" });
    for (const bad of ["01/02/2024", "Jan 2 2024", "2024-02-30", "2024-01-02 later"]) expect(parseCellText({ editor: "date" }, bad, {})).toEqual({ ok: false });
  });
  it("clears cells to an empty value of the column's type", () => {
    expect([emptyCellValue({ editor: "number" }), emptyCellValue({ editor: "date" }), emptyCellValue({ editor: "checkbox" }), emptyCellValue({})]).toEqual([null, null, false, ""]);
  });

  it("is not committed when it is not a number", async () => {
    type Row = { id: string; qty: number };
    const onCellEdit = vi.fn();
    const readText = vi.fn(async () => "abc");
    Object.defineProperty(navigator, "clipboard", { value: { readText, writeText: vi.fn() }, configurable: true });
    const { container } = render(
      <DataGrid<Row> data={[{ id: "1", qty: 1 }]} columns={[{ accessorKey: "qty", header: "Qty", size: 80, meta: { editable: true, editor: "number" } }]} getRowId={(r) => r.id} onCellEdit={onCellEdit} />,
    );
    const grid = container.querySelector('[role="grid"]')!;
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    fireEvent.keyDown(grid, { key: "v", ctrlKey: true });
    await waitFor(() => expect(readText).toHaveBeenCalled());
    await act(async () => {});
    expect(onCellEdit).not.toHaveBeenCalled();
  });
});
