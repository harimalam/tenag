import { describe, expect, it, onTestFinished, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axe from "axe-core";
import { Chart, DataGrid, buildChartData, buildPivot, type GridColumnDef } from "../src";
import { useGridBlockQuery, type BlockRequest } from "../src/query";

type S = { id: string; region: string; product: string; qty: number };
const sales: S[] = [
  { id: "1", region: "EMEA", product: "A", qty: 2 },
  { id: "2", region: "EMEA", product: "B", qty: 3 },
  { id: "3", region: "APAC", product: "A", qty: 5 },
  { id: "4", region: "EMEA", product: "A", qty: 4 },
];
const cols: GridColumnDef<S>[] = [
  { accessorKey: "region", header: "Region", size: 120 },
  { accessorKey: "product", header: "Product", size: 120 },
  { accessorKey: "qty", header: "Qty", size: 80, meta: { filterType: "number" } },
];

describe("pivot", () => {
  it("builds rows, column groups per pivot value and a total", () => {
    const { data, columns } = buildPivot(sales, cols, { rows: ["region"], columns: "product", values: [{ column: "qty", agg: "sum" }] });
    expect(data.map((r) => [r.region, r["p\u0001A\u00010"], r["p\u0001B\u00010"], r["p\u0001*\u00010"]])).toEqual([["EMEA", 6, 3, 9], ["APAC", 5, null, 5]]);
    expect(columns.map((c) => c.header)).toEqual(["Region", "A", "B", "Total"]);
  });
  it("averages and renders through the grid with grouped headers", () => {
    const { container } = render(<DataGrid data={sales} columns={cols} getRowId={(r) => r.id} pivot={{ rows: ["region"], columns: "product", values: [{ column: "qty", agg: "avg", label: "Avg qty" }] }} />);
    expect(screen.getAllByRole("columnheader").map((h) => h.textContent)).toEqual(expect.arrayContaining(["Region", "A", "B", "Total", "Avg qty"]));
    const row = container.querySelector(".tenag__body .tenag__row")!.textContent!;
    expect(row).toContain("EMEA");
    expect(row).toContain("3");
  });
  it("without a pivot column it is a group-by table", () => {
    const { data } = buildPivot(sales, cols, { rows: ["region"], values: [{ column: "qty", agg: "count" }] });
    expect(data.map((r) => r["p\u0001*\u00010"])).toEqual([3, 1]);
  });
});

describe("charts", () => {
  it("derives categories and numeric series from a block", () => {
    const d = buildChartData(["Region", "Qty", "Cost"], [["EMEA", 2, "5"], ["APAC", 3, "6"]])!;
    expect(d.categories).toEqual(["EMEA", "APAC"]);
    expect(d.series.map((s) => [s.name, s.values])).toEqual([["Qty", [2, 3]], ["Cost", [5, 6]]]);
    expect(buildChartData(["A"], [["x"]])).toBeNull();
  });
  it("renders an accessible svg for bar, line and pie", async () => {
    for (const type of ["bar", "line", "pie"] as const) {
      const { container, unmount } = render(<Chart type={type} categories={["a", "b"]} series={[{ name: "Qty", values: [1, 3] }]} />);
      expect(screen.getByRole("img").getAttribute("aria-labelledby")).toBeTruthy();
      expect(container.querySelectorAll(type === "bar" ? "rect" : type === "line" ? "circle" : "path")).toHaveLength(2);
      const res = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
      expect(res.violations.map((v) => v.id)).toEqual([]);
      unmount();
    }
  });
  it("toolbar Chart button opens a dialog for the visible rows and switches type; Escape closes", () => {
    render(<DataGrid data={sales} columns={cols} getRowId={(r) => r.id} charts />);
    fireEvent.click(screen.getByRole("button", { name: "Chart" }));
    const dlg = screen.getByRole("dialog", { name: "Chart" });
    expect(within(dlg).getByRole("img")).toBeTruthy();
    fireEvent.click(within(dlg).getByRole("button", { name: "Pie" }));
    expect(within(dlg).getByRole("button", { name: "Pie" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  it("charts the selected range from the context menu", () => {
    const { container } = render(<DataGrid data={sales} columns={cols} getRowId={(r) => r.id} charts rangeSelection contextMenu />);
    const cell = (r: number, c: number) => container.querySelectorAll(".tenag__body .tenag__row")[r]!.querySelectorAll('[role="gridcell"]')[c] as HTMLElement;
    fireEvent.mouseDown(cell(0, 0));
    fireEvent.mouseMove(cell(2, 2), { buttons: 1 });
    fireEvent.mouseUp(document);
    fireEvent.contextMenu(cell(1, 1), { clientX: 10, clientY: 10, button: 2 });
    fireEvent.click(screen.getByRole("menuitem", { name: "Chart this range" }));
    expect(screen.getByRole("dialog", { name: "Chart" })).toBeTruthy();
  });
});

describe("server-side row model (blocks)", () => {
  const total = 1000;
  const mk = (i: number) => ({ id: String(i), name: `row ${i}`, qty: i });
  type P = ReturnType<typeof mk>;
  const pcols: GridColumnDef<P>[] = [{ accessorKey: "name", header: "Name", size: 150 }, { accessorKey: "qty", header: "Qty", size: 80 }];

  function Host({ fetcher }: { fetcher: (r: BlockRequest) => Promise<{ rows: P[]; rowCount: number }> }) {
    const { gridProps } = useGridBlockQuery<P>({ queryKey: ["blocks"], queryFn: fetcher, getRowId: (r) => r.id, blockSize: 50 });
    return <DataGrid {...gridProps} columns={pcols} height={200} rowHeight={40} />;
  }
  const client = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

  it("knows the total, loads block 0, shows skeletons for the rest, and fetches the block you scroll to", async () => {
    const fetcher = vi.fn(async (r: BlockRequest) => ({ rows: Array.from({ length: Math.min(r.endRow, total) - r.startRow }, (_, k) => mk(r.startRow + k)), rowCount: total }));
    const { container } = render(<QueryClientProvider client={client()}><Host fetcher={fetcher} /></QueryClientProvider>);
    await waitFor(() => expect(container.querySelector(".tenag__body .tenag__row")!.textContent).toContain("row 0"));
    expect(fetcher.mock.calls[0]![0]).toMatchObject({ startRow: 0, endRow: 50 });
    // the body is sized for all 1000 rows
    expect((container.querySelector(".tenag__body") as HTMLElement).style.height).toBe(`${total * 40}px`);
    // jump far down: only the blocks around that position are requested, not the ones in between
    const vp = container.querySelector(".tenag__viewport") as HTMLElement;
    vp.scrollTop = 40 * 500;
    fireEvent.scroll(vp);
    await waitFor(() => expect(fetcher.mock.calls.some((c) => c[0].startRow === 500)).toBe(true), { timeout: 3000 });
    expect(fetcher.mock.calls.some((c) => c[0].startRow === 250)).toBe(false);
  });

  it("shows the blocks in view when they loaded in the same millisecond as the previous ones", async () => {
    // freeze the clock so every block has the same dataUpdatedAt
    vi.spyOn(Date, "now").mockReturnValue(1_700_000_000_000);
    onTestFinished(() => { vi.restoreAllMocks(); });
    const fetcher = async (r: BlockRequest) => ({ rows: Array.from({ length: r.endRow - r.startRow }, (_, k) => mk(r.startRow + k)), rowCount: total });
    const qc = client();
    const { result } = renderHook(() => useGridBlockQuery<P>({ queryKey: ["same-ms"], queryFn: fetcher, getRowId: (r) => r.id, blockSize: 50 }), {
      wrapper: ({ children }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>,
    });
    const rowAt = (i: number) => (result.current.gridProps.data[i] as P | undefined)?.name;
    const view = async (first: number, expected: string) => {
      act(() => result.current.gridProps.onVisibleRowsChange(first, first + 10));
      await waitFor(() => expect(rowAt(first)).toBe(expected));
    };
    await waitFor(() => expect(rowAt(0)).toBe("row 0"));
    await view(100, "row 100");
    await view(400, "row 400");
    // blocks 1-3 come from the cache: same timestamps as blocks 7-9, but different blocks
    await view(100, "row 100");
  });

  it("passes sorting to the server and goes back to block 0", async () => {
    const fetcher = vi.fn(async (r: BlockRequest) => ({ rows: Array.from({ length: Math.min(r.endRow, total) - r.startRow }, (_, k) => mk(r.startRow + k)), rowCount: total }));
    const { container } = render(<QueryClientProvider client={client()}><Host fetcher={fetcher} /></QueryClientProvider>);
    await waitFor(() => expect(container.querySelector(".tenag__body .tenag__row")).toBeTruthy());
    fireEvent.click(screen.getByRole("columnheader", { name: /Qty/ }));
    await waitFor(() => expect(fetcher.mock.calls.some((c) => c[0].sorting.length === 1 && c[0].startRow === 0)).toBe(true));
  });
});
