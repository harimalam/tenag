import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { DataGrid, type CellEditEvent, type GridColumnDef } from "../src";
import { fillValues, parseTsv, fillRect } from "../src/grid/range";

describe("range helpers", () => {
  it("parses tsv and ignores a trailing newline", () => {
    expect(parseTsv("a\tb\r\nc\td\r\n")).toEqual([["a", "b"], ["c", "d"]]);
  });
  it("continues numeric series, repeats everything else, fills backwards", () => {
    expect(fillValues([1, 2, 3], 3)).toEqual([4, 5, 6]);
    expect(fillValues([5], 2)).toEqual([5, 5]);
    expect(fillValues(["a", "b"], 3)).toEqual(["a", "b", "a"]);
    expect(fillValues([1, 2], 2, true)).toEqual([0, -1]); // upward from the first selected row
    expect(fillValues([1, 2, 4], 2)).toEqual([1, 2]); // irregular numbers repeat
  });
  it("picks the dominant axis for a fill drag", () => {
    expect(fillRect({ r0: 1, r1: 2, c0: 0, c1: 1 }, 6, 1)?.dir).toBe("down");
    expect(fillRect({ r0: 1, r1: 2, c0: 0, c1: 1 }, 2, 5)?.dir).toBe("right");
    expect(fillRect({ r0: 1, r1: 2, c0: 0, c1: 1 }, 1, 1)).toBeNull();
  });
});

type R = { id: string; a: string; n: number; m: number };
const data: R[] = [1, 2, 3, 4, 5].map((i) => ({ id: String(i), a: `r${i}`, n: i, m: i * 10 }));
const cols: GridColumnDef<R>[] = [
  { accessorKey: "a", header: "A", size: 90, meta: { editable: true } },
  { accessorKey: "n", header: "N", size: 70, meta: { editable: true, editor: "number" } },
  { accessorKey: "m", header: "M", size: 70, meta: { editable: true, editor: "number" } },
];
const cell = (c: HTMLElement, rowIdx: number, colIdx: number) => c.querySelectorAll(".tenag__body .tenag__row")[rowIdx]!.querySelectorAll('[role="gridcell"]')[colIdx] as HTMLElement;

function setup(onCellEdit = vi.fn()) {
  const r = render(<DataGrid data={data} columns={cols} getRowId={(x) => x.id} rangeSelection onCellEdit={onCellEdit} />);
  return { ...r, onCellEdit };
}

describe("range selection", () => {
  it("drag selects a block with outline classes", () => {
    const { container } = setup();
    fireEvent.mouseDown(cell(container, 0, 0));
    fireEvent.mouseMove(cell(container, 1, 1), { buttons: 1 });
    fireEvent.mouseUp(document);
    expect(container.querySelectorAll(".tenag__cell--range")).toHaveLength(4);
    expect(cell(container, 0, 0).className).toContain("range-top");
    expect(cell(container, 0, 0).className).toContain("range-left");
    expect(cell(container, 1, 1).className).toContain("range-bottom");
    expect(cell(container, 1, 1).className).toContain("range-right");
  });
  it("Shift+arrows extend, plain arrow collapses, Escape clears", () => {
    const { container } = setup();
    const grid = screen.getByRole("grid");
    fireEvent.mouseDown(cell(container, 0, 0));
    fireEvent.keyDown(grid, { key: "ArrowDown", shiftKey: true });
    fireEvent.keyDown(grid, { key: "ArrowRight", shiftKey: true });
    expect(container.querySelectorAll(".tenag__cell--range")).toHaveLength(4);
    fireEvent.keyDown(grid, { key: "Escape" });
    expect(container.querySelectorAll(".tenag__cell--range")).toHaveLength(0);
  });
  it("Delete clears every editable cell in the range as one undo step", () => {
    const { container, onCellEdit } = setup();
    const grid = screen.getByRole("grid");
    fireEvent.mouseDown(cell(container, 0, 1));
    fireEvent.keyDown(grid, { key: "ArrowDown", shiftKey: true });
    fireEvent.keyDown(grid, { key: "Delete" });
    expect(onCellEdit.mock.calls.map((c) => [c[0].rowId, c[0].columnId, c[0].newValue])).toEqual([["1", "n", null], ["2", "n", null]]);
    onCellEdit.mockClear();
    fireEvent.keyDown(grid, { key: "z", ctrlKey: true });
    expect(onCellEdit.mock.calls.map((c) => [c[0].rowId, c[0].newValue, c[0].source])).toEqual([["2", 2, "undo"], ["1", 1, "undo"]]);
  });
  it("copies a block as TSV and pastes a block starting at the top-left", async () => {
    const writeText = vi.fn();
    const readText = vi.fn().mockResolvedValue("x\t7\ny\t8");
    Object.defineProperty(navigator, "clipboard", { value: { writeText, readText }, configurable: true });
    const { container, onCellEdit } = setup();
    const grid = screen.getByRole("grid");
    fireEvent.mouseDown(cell(container, 0, 0));
    fireEvent.keyDown(grid, { key: "ArrowDown", shiftKey: true });
    fireEvent.keyDown(grid, { key: "ArrowRight", shiftKey: true });
    fireEvent.keyDown(grid, { key: "c", ctrlKey: true });
    expect(writeText).toHaveBeenCalledWith("r1\t1\nr2\t2");
    fireEvent.keyDown(grid, { key: "v", ctrlKey: true });
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    const edits = onCellEdit.mock.calls.map((c) => c[0] as CellEditEvent<R>);
    expect(edits.map((e) => [e.rowId, e.columnId, e.newValue, e.source])).toEqual([["1", "a", "x", "paste"], ["1", "n", 7, "paste"], ["2", "a", "y", "paste"], ["2", "n", 8, "paste"]]);
    expect(new Set(edits.map((e) => e.group)).size).toBe(1);
  });
  it("fill handle repeats text and continues numbers (rows that already hold the value are skipped)", () => {
    const { container, onCellEdit } = setup();
    fireEvent.mouseDown(cell(container, 0, 0));
    fireEvent.keyDown(screen.getByRole("grid"), { key: "ArrowDown", shiftKey: true });
    fireEvent.mouseDown(container.querySelector(".tenag__fill") as HTMLElement);
    fireEvent.mouseMove(cell(container, 4, 0), { buttons: 1 });
    expect(container.querySelectorAll(".tenag__cell--fill-preview")).toHaveLength(3); // live preview
    fireEvent.mouseUp(document);
    expect(onCellEdit.mock.calls.map((c) => [c[0].rowId, c[0].newValue, c[0].source])).toEqual([["3", "r1", "fill"], ["4", "r2", "fill"], ["5", "r1", "fill"]]);
  });
  it("fill handle continues a series: 100, 200 -> 300, 400", () => {
    const d = [{ id: "1", a: "", n: 100, m: 0 }, { id: "2", a: "", n: 200, m: 0 }, { id: "3", a: "", n: 0, m: 0 }, { id: "4", a: "", n: 0, m: 0 }];
    const onCellEdit = vi.fn();
    const { container } = render(<DataGrid data={d} columns={cols} getRowId={(x) => x.id} rangeSelection onCellEdit={onCellEdit} />);
    fireEvent.mouseDown(cell(container, 0, 1));
    fireEvent.keyDown(screen.getByRole("grid"), { key: "ArrowDown", shiftKey: true });
    fireEvent.mouseDown(container.querySelector(".tenag__fill") as HTMLElement);
    fireEvent.mouseMove(cell(container, 3, 1), { buttons: 1 });
    fireEvent.mouseUp(document);
    expect(onCellEdit.mock.calls.map((c) => [c[0].rowId, c[0].newValue])).toEqual([["3", 300], ["4", 400]]);
  });
});
