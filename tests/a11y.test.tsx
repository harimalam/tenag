import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import axe from "axe-core";
import { describe, it, expect } from "vitest";
import { DataGrid, defaultLocale, type GridColumnDef, type GridLocale } from "../src";

type P = { id: string; name: string; age: number; ok: boolean };
const data: P[] = Array.from({ length: 5 }, (_, i) => ({ id: String(i), name: `n${i}`, age: i, ok: i % 2 === 0 }));
const columns: GridColumnDef<P>[] = [
  { accessorKey: "name", header: "Name", size: 120, meta: { editable: true } },
  { id: "grp", header: "Group", columns: [
    { accessorKey: "age", header: "Age", size: 80, meta: { filterType: "number" } },
    { accessorKey: "ok", header: "OK", size: 80, meta: { filterType: "boolean", editable: true, editor: "checkbox" } },
  ] },
];

async function violations(el: HTMLElement) {
  const res = await axe.run(el, {
    // jsdom has no layout/styles, so colour contrast cannot be evaluated here
    rules: { "color-contrast": { enabled: false } },
  });
  return res.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")})`);
}

describe("accessibility (axe)", () => {
  it("basic grid has no violations", async () => {
    const { container } = render(<DataGrid data={data} columns={columns} getRowId={(r) => r.id} />);
    expect(await violations(container)).toEqual([]);
  });

  it("fully featured grid has no violations", async () => {
    const { container } = render(
      <DataGrid data={data} columns={columns} getRowId={(r) => r.id} selection="multiple" filterable quickFilter columnChooser
        reorderableColumns rowDrag pagination csvExport pinnedTopRows={["0"]} pinnedBottomRows={["4"]} />,
    );
    expect(await violations(container)).toEqual([]);
  });

  it("spanning, full-width and grouped grids have no violations", async () => {
    const cols: GridColumnDef<P>[] = [
      { accessorKey: "ok", header: "OK", size: 80, spanRows: true },
      { accessorKey: "name", header: "Name", size: 120, spanColumns: ({ row }) => (row.original.id === "3" ? 2 : 1) } as GridColumnDef<P>,
      { accessorKey: "age", header: "Age", size: 80, meta: { aggregation: "sum" } },
    ];
    const sorted = [...data].sort((a, b) => Number(a.ok) - Number(b.ok));
    const a = render(<DataGrid data={sorted} columns={cols} getRowId={(r) => r.id} />);
    expect(await violations(a.container)).toEqual([]);
    const b = render(<DataGrid data={data} columns={cols} getRowId={(r) => r.id} fullWidthRows={{ when: (r) => r.id === "1", render: (r) => <span>{r.name}</span> }} />);
    expect(await violations(b.container)).toEqual([]);
    const c = render(<DataGrid data={data} columns={cols} getRowId={(r) => r.id} groupBy={["ok"]} />);
    expect(await violations(c.container)).toEqual([]);
  });

  it("column-virtualized wide grid has no violations", async () => {
    const wide: GridColumnDef<P>[] = Array.from({ length: 60 }, (_, i) => ({ id: `c${i}`, header: `C${i}`, size: 100, accessorFn: (r) => r.age + i }));
    const { container } = render(<DataGrid data={data} columns={wide} getRowId={(r) => r.id} />);
    expect(await violations(container)).toEqual([]);
  });
});

describe("row numbering for assistive technology", () => {
  const flat: GridColumnDef<P>[] = [
    { accessorKey: "name", header: "Name", size: 120 },
    { accessorKey: "age", header: "Age", size: 80, meta: { total: "sum" } },
  ];
  const indexes = (c: HTMLElement) => [...c.querySelectorAll('[role="row"]')].map((r) => Number(r.getAttribute("aria-rowindex")));

  it("numbers header, filter, pinned, body and total rows once each, and counts them all", () => {
    const { container } = render(
      <DataGrid data={data} columns={flat} getRowId={(r) => r.id} filterable totals pinnedTopRows={["0"]} pinnedBottomRows={["4"]} />,
    );
    // header 1, filter 2, pinned top 3, body 4-6, pinned bottom 7, total 8
    expect(indexes(container)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(screen.getByRole("grid").getAttribute("aria-rowcount")).toBe("8");
  });

  it("counts every page and continues the numbering on the next page", () => {
    const { container } = render(<DataGrid data={data} columns={flat} getRowId={(r) => r.id} pagination={{ pageSize: 2 }} />);
    expect(screen.getByRole("grid").getAttribute("aria-rowcount")).toBe("6");
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(indexes(container)).toEqual([1, 4, 5]);
  });

  it("does not count pinned rows twice when paginated", () => {
    render(<DataGrid data={data} columns={flat} getRowId={(r) => r.id} pagination={{ pageSize: 2 }} pinnedTopRows={["0"]} />);
    // header 1 + pinned 1 + the other 4 rows
    expect(screen.getByRole("grid").getAttribute("aria-rowcount")).toBe("6");
  });

  it("counts a pinned row that the filter hides only once when paginated", async () => {
    render(<DataGrid data={data} columns={columns} getRowId={(r) => r.id} filterable filterDebounce={0} pagination={{ pageSize: 2 }} pinnedTopRows={["0"]} />);
    fireEvent.change(screen.getByLabelText("Filter Age"), { target: { value: ">2" } });
    // 2 header rows + filter row + pinned row 0 (kept although filtered out) + rows 3 and 4
    await waitFor(() => expect(screen.getByRole("grid").getAttribute("aria-rowcount")).toBe("6"));
  });

  it("counts the detail panels of the current page when paginated", () => {
    const { container } = render(
      <DataGrid data={data} columns={flat} getRowId={(r) => r.id} pagination={{ pageSize: 2 }} masterDetail={{ render: (r) => r.name, height: 40 }} />,
    );
    fireEvent.click(screen.getAllByRole("button", { name: "Expand row" })[0]!);
    // header 1, row 0, its detail panel, row 1
    expect(indexes(container)).toEqual([1, 2, 3, 4]);
    expect(screen.getByRole("grid").getAttribute("aria-rowcount")).toBe("7");
  });

  it("uses the server total", () => {
    render(<DataGrid data={data.slice(0, 2)} columns={flat} getRowId={(r) => r.id} serverSide rowCount={500} />);
    expect(screen.getByRole("grid").getAttribute("aria-rowcount")).toBe("501");
  });
});

/** Keys added in 0.2. A translation that predates them must still be a valid `GridLocale`. */
type AddedIn02 = "selectColumn" | "dragHandleColumn" | "expandGroup" | "collapseGroup" | "expandRow" | "collapseRow" | "pagination"
  | "notANumber" | "advGroup" | "advMatch" | "advColumn" | "advOperator" | "advValue" | "advValueTo" | "advOperators" | "formatNumber";

describe("locale", () => {
  it("accepts a complete translation written before 0.2 and fills the newer keys from the default", () => {
    const legacy: Omit<typeof defaultLocale, AddedIn02> = { ...defaultLocale, selectAll: "Alle" };
    const translation: GridLocale = legacy; // a type error here breaks existing translations
    render(<DataGrid data={data} columns={columns} getRowId={(r) => r.id} selection="multiple" pagination locale={translation} />);
    expect(screen.getByLabelText("Alle")).toBeTruthy();
    expect(screen.getByRole("navigation", { name: defaultLocale.pagination })).toBeTruthy();
  });

  it("reaches every built-in label", () => {
    render(
      <DataGrid data={data} columns={columns} getRowId={(r) => r.id} selection="multiple" rowDrag pagination
        locale={{ selectAll: "Alle", selectRow: "Zeile", dragRow: "Ziehen", dragHandleColumn: "Griff", pagination: "Seiten" }} />,
    );
    expect(screen.getByLabelText("Alle")).toBeTruthy();
    expect(screen.getAllByLabelText("Zeile")).toHaveLength(5);
    expect(screen.getAllByLabelText("Ziehen")).toHaveLength(5);
    expect(screen.getByText("Griff")).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "Seiten" })).toBeTruthy();
  });

  it("announces editor errors to screen readers", () => {
    type N = { id: string; qty: number };
    const { container } = render(
      <DataGrid<N> data={[{ id: "1", qty: 1 }]} columns={[{ accessorKey: "qty", header: "Qty", size: 80, meta: { editable: true, validate: (v: unknown) => (Number(v) < 0 ? "Muss positiv sein" : null) } }]}
        getRowId={(r) => r.id} />,
    );
    const grid = screen.getByRole("grid");
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    fireEvent.keyDown(grid, { key: "Enter" });
    const input = container.querySelector("input.tenag__editor") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "-1" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(document.getElementById(input.getAttribute("aria-describedby")!)!.textContent).toBe("Muss positiv sein");
    expect(screen.getByRole("alert").textContent).toBe("Muss positiv sein");
  });
});
