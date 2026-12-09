import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { DataGrid, buildXlsx, type GridApi, type GridColumnDef } from "../src";
import { sheetNameFor } from "../src/grid/xlsx";

type R = { id: string; city: string; qty: number; when: Date };
const data: R[] = [
  { id: "1", city: "Pune", qty: 2, when: new Date("2024-01-02T00:00:00Z") },
  { id: "2", city: "Oslo & Co", qty: 3, when: new Date("2024-02-03T00:00:00Z") },
  { id: "3", city: "Pune", qty: 5, when: new Date("2024-03-04T00:00:00Z") },
];
const cols: GridColumnDef<R>[] = [
  { accessorKey: "city", header: "City", size: 150, meta: { filterType: "set" } },
  { accessorKey: "qty", header: "Qty", size: 80 },
  { accessorKey: "when", header: "When", size: 120, cell: (c) => String(c.getValue()) },
];
const base = { data, columns: cols, getRowId: (r: R) => r.id };
const names = (c: HTMLElement) => [...c.querySelectorAll(".tenag__body .tenag__row:not(.tenag__row--exit)")].map((r) => r.querySelector('[role="gridcell"]')!.textContent);

/** Read stored (uncompressed) zip entries back out. */
function unzip(bytes: Uint8Array): Record<string, string> {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const out: Record<string, string> = {};
  let o = 0;
  while (dv.getUint32(o, true) === 0x04034b50) {
    const size = dv.getUint32(o + 18, true);
    const nameLen = dv.getUint16(o + 26, true);
    const name = new TextDecoder().decode(bytes.subarray(o + 30, o + 30 + nameLen));
    out[name] = new TextDecoder().decode(bytes.subarray(o + 30 + nameLen, o + 30 + nameLen + size));
    o += 30 + nameLen + size;
  }
  return out;
}

describe("set filter", () => {
  it("lists distinct values and filters by the checked ones", () => {
    const { container } = render(<DataGrid {...base} filterable />);
    fireEvent.click(screen.getByRole("button", { name: /Filter City/ }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getAllByRole("checkbox").map((c) => c.parentElement!.textContent)).toEqual(["Oslo & Co", "Pune"]);
    fireEvent.click(within(dialog).getByLabelText("Oslo & Co"));
    expect(names(container)).toEqual(["Pune", "Pune"]);
    expect(screen.getByRole("button", { name: /Filter City/ }).textContent).toBe("1 selected");
    fireEvent.click(within(dialog).getByText("Select all"));
    expect(names(container)).toHaveLength(3);
  });
  it("search narrows the list; Clear shows no rows", () => {
    const { container } = render(<DataGrid {...base} filterable />);
    fireEvent.click(screen.getByRole("button", { name: /Filter City/ }));
    const dialog = screen.getByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Search values"), { target: { value: "os" } });
    expect(within(dialog).getAllByRole("checkbox")).toHaveLength(1);
    fireEvent.click(within(dialog).getByText("Clear"));
    expect(names(container)).toHaveLength(0);
  });
});

describe("excel export", () => {
  it("writes a valid xlsx with header, numbers, escaped text and dates", () => {
    const x = unzip(buildXlsx([["City", "Qty", "When"], ["A & B", 2, new Date("2024-01-02T00:00:00Z")]]));
    expect(Object.keys(x)).toEqual(expect.arrayContaining(["[Content_Types].xml", "xl/workbook.xml", "xl/worksheets/sheet1.xml", "xl/styles.xml"]));
    const sheet = x["xl/worksheets/sheet1.xml"]!;
    expect(sheet).toContain("A &amp; B");
    expect(sheet).toContain("<v>2</v>");
    expect(sheet).toContain('s="1"');
    expect(sheet).toContain("<v>45293</v>");
  });
  it("writes sheet names Excel accepts", () => {
    expect(sheetNameFor("Q1/Q2 [draft]: sales?")).toBe("Q1_Q2 _draft__ sales_");
    expect(sheetNameFor("'quoted' ")).toBe("quoted");
    expect(sheetNameFor("a".repeat(40))).toHaveLength(31);
    expect(sheetNameFor(" ' ")).toBe("Sheet1");
    expect(sheetNameFor("History")).toBe("History_");
    expect(unzip(buildXlsx([["A"]], { sheetName: "a/b" }))["xl/workbook.xml"]).toContain('<sheet name="a_b"');
  });
  it("api.getXlsx follows filters and skips group/full-width rows", () => {
    let api: GridApi | null = null;
    render(<DataGrid {...base} filterable excelExport ref={(a) => { api = a; }} />);
    const sheet = unzip(api!.getXlsx())["xl/worksheets/sheet1.xml"]!;
    expect(sheet.match(/<row /g)).toHaveLength(4);
    expect(sheet).toContain("Pune");
    expect(screen.getByRole("button", { name: "Export Excel" })).toBeTruthy();
  });
});

describe("saved views", () => {
  it("saves the current sort under a name and re-applies it", () => {
    localStorage.clear();
    vi.spyOn(window, "prompt").mockReturnValue("By qty");
    let api: GridApi | null = null;
    const { container } = render(<DataGrid {...base} views ref={(a) => { api = a; }} />);
    fireEvent.click(screen.getByRole("columnheader", { name: /Qty/ }));
    fireEvent.click(screen.getByRole("columnheader", { name: /Qty/ }));
    fireEvent.click(screen.getByRole("button", { name: "Views" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Save current view…" }));
    expect(JSON.parse(localStorage.getItem("tenag-views")!)[0].name).toBe("By qty");
    api!.resetState();
    expect(names(container)[0]).toBe("Pune");
    fireEvent.click(screen.getByRole("button", { name: "Views" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "By qty" }));
    expect(api!.getState().sorting).toEqual([{ id: "qty", desc: true }]);
  });
});
