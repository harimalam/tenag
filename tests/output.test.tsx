import { createRef } from "react";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { DataGrid, buildCsv, csvEscape, parseState, serializeState, useGridStatePersistence, type GridApi, type GridColumnDef, type GridState } from "../src";

type P = { id: string; name: string; note: string; age: number };
const data: P[] = [
  { id: "1", name: "Alice", note: 'says "hi", ok', age: 30 },
  { id: "2", name: "Bob", note: "=SUM(A1)", age: -5 },
  { id: "3", name: "Carol", note: "plain", age: 50 },
];
const columns: GridColumnDef<P>[] = [
  { accessorKey: "name", header: "Name", size: 100 },
  { accessorKey: "note", header: "Note", size: 100 },
  { accessorKey: "age", header: "Age", size: 60 },
];

describe("csv", () => {
  it("escapes quotes/separators and neutralises formulas but not negative numbers", () => {
    expect(csvEscape('a"b', ",", true)).toBe('"a""b"');
    expect(csvEscape("x,y", ",", true)).toBe('"x,y"');
    expect(csvEscape("=cmd|' /C calc'!A0", ",", true)).toContain("'=cmd");
    expect(csvEscape(-5, ",", true)).toBe("-5");
    expect(csvEscape("-5", ",", true)).toBe("-5");
  });

  it("exports filtered+sorted rows, honours hidden columns and selection", () => {
    const ref = createRef<GridApi>();
    render(<DataGrid ref={ref} data={data} columns={columns} getRowId={(r) => r.id} selection="multiple" hiddenColumns={["note"]} />);
    fireEvent.click(screen.getByText("Age"));
    const csv = ref.current!.getCsv();
    expect(csv.split("\r\n")).toEqual(["Name,Age", "Bob,-5", "Alice,30", "Carol,50"]);
    fireEvent.click(screen.getAllByLabelText("Select row")[0]!);
    expect(ref.current!.getCsv({ onlySelected: true }).split("\r\n")).toEqual(["Name,Age", "Bob,-5"]);
    expect(ref.current!.getCsv({ includeHeaders: false, separator: ";" }).split("\r\n")[0]).toBe("Bob;-5");
  });

  it("buildCsv keeps all pages (not only the current one)", () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ id: String(i), name: `n${i}`, note: "", age: i }));
    const ref = createRef<GridApi>();
    render(<DataGrid ref={ref} data={many} columns={columns} getRowId={(r) => r.id} pagination={{ pageSize: 10 }} />);
    expect(ref.current!.getCsv().split("\r\n")).toHaveLength(31);
    expect(buildCsv).toBeTypeOf("function");
  });

  it("toolbar button downloads", () => {
    const createUrl = vi.fn(() => "blob:x");
    (URL as unknown as { createObjectURL: unknown }).createObjectURL = createUrl;
    (URL as unknown as { revokeObjectURL: unknown }).revokeObjectURL = vi.fn();
    render(<DataGrid data={data} columns={columns} csvExport={{ fileName: "people" }} />);
    fireEvent.click(screen.getByText("Export CSV"));
    expect(createUrl).toHaveBeenCalled();
  });
});

describe("state persistence", () => {
  const base: GridState = {
    sorting: [{ id: "name", desc: true }], columnFilters: [{ id: "age", value: ">3" }], globalFilter: "x",
    columnVisibility: { note: false }, columnOrder: ["age", "name"], columnSizing: { name: 200 },
    columnPinning: { start: ["name"], end: [] }, rowSelection: { "1": true }, rowPinning: { top: [], bottom: [] },
    pagination: { pageIndex: 4, pageSize: 50 }, grouping: [], expanded: {},
  };

  it("round-trips the useful slices and drops selection/page index", () => {
    const restored = parseState(serializeState(base))!;
    expect(restored.sorting).toEqual(base.sorting);
    expect(restored.columnVisibility).toEqual({ note: false });
    expect(restored.pagination).toEqual({ pageIndex: 0, pageSize: 50 });
    expect("rowSelection" in restored).toBe(false);
  });

  it("ignores malformed json", () => {
    expect(parseState("{nope")).toBeUndefined();
    expect(parseState("123")).toBeUndefined();
    expect(parseState(null)).toBeUndefined();
  });

  it("drops slices whose entries do not fit, keeping the rest", () => {
    const restored = parseState(JSON.stringify({
      sorting: [1, "name"],
      columnFilters: [{ value: "x" }],
      columnVisibility: { note: "no" },
      columnOrder: ["a", 2],
      columnSizing: { name: "wide", age: -5 },
      columnPinning: { start: "name" },
      pageSize: -10,
      globalFilter: "ok",
    }))!;
    expect(restored).toEqual({ globalFilter: "ok" });
    expect(parseState("[]")).toBeUndefined();
    expect(parseState(JSON.stringify({ columnPinning: { start: ["name"] }, columnSizing: { name: 180 } }))).toEqual({
      columnPinning: { start: ["name"], end: [] }, columnSizing: { name: 180 },
    });
  });

  it("restores into the grid and saves changes", async () => {
    const store = new Map<string, string>([["g", JSON.stringify({ sorting: [{ id: "name", desc: true }], columnVisibility: { note: false } })]]);
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) } as unknown as Storage;
    function H() {
      const p = useGridStatePersistence("g", { storage, debounce: 0 });
      return <DataGrid data={data} columns={columns} getRowId={(r) => r.id} initialState={p.initialState} onStateChange={p.onStateChange} />;
    }
    const { container } = render(<H />);
    await waitFor(() => expect([...container.querySelectorAll('[role="columnheader"]')].map((h) => h.textContent?.replace(/[▲▼]/g, ""))).toEqual(["Name", "Age"]));
    expect(container.querySelector('[role="columnheader"]')!.getAttribute("aria-sort")).toBe("descending");
    fireEvent.click(screen.getByText("Age"));
    await waitFor(() => expect(JSON.parse(store.get("g")!).sorting.some((s: { id: string }) => s.id === "age")).toBe(true));
  });
});

describe("rtl, print, overlays", () => {
  it("sets dir and swaps arrow keys in RTL", () => {
    const { container } = render(<DataGrid data={data} columns={columns} getRowId={(r) => r.id} dir="rtl" />);
    const grid = screen.getByRole("grid");
    expect(grid.closest("[dir]")!.getAttribute("dir")).toBe("rtl");
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    fireEvent.keyDown(grid, { key: "ArrowLeft" }); // visually "next" in RTL
    expect(container.querySelector(".tenag__cell--focused")!.textContent).toBe('says "hi", ok');
  });

  it("printLayout renders every row without virtual positioning", () => {
    const many = Array.from({ length: 300 }, (_, i) => ({ id: String(i), name: `n${i}`, note: "", age: i }));
    const { container } = render(<DataGrid data={many} columns={columns} getRowId={(r) => r.id} printLayout />);
    expect(container.querySelectorAll(".tenag__body .tenag__row")).toHaveLength(300);
    expect(container.querySelector(".tenag__row--static")).toBeTruthy();
  });

  it("custom overlays", () => {
    const { rerender } = render(<DataGrid data={[]} columns={columns} emptyOverlay={<b>Nothing here</b>} />);
    expect(screen.getByText("Nothing here")).toBeTruthy();
    rerender(<DataGrid data={[]} columns={columns} loading loadingOverlay={<i>Wait…</i>} />);
    expect(screen.getByText("Wait…")).toBeTruthy();
    rerender(<DataGrid data={[]} columns={columns} locale={{ noRows: "Aucune ligne" }} />);
    expect(screen.getByText("Aucune ligne")).toBeTruthy();
    void act;
  });
});
