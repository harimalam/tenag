import { describe, it, expect } from "vitest";
import { leafRows, selectedRows } from "../src/grid/leafRows";

type Row = { id: string; grouped: boolean; sub: Row[]; sel: boolean; getIsGrouped(): boolean; subRows: Row[]; getIsSelected(): boolean };
const row = (id: string, sel = false, sub: Row[] = []): Row => ({ id, grouped: sub.length > 0, sub, sel, getIsGrouped: () => sub.length > 0, subRows: sub, getIsSelected: () => sel });

describe("leafRows / selectedRows", () => {
  it("returns the very same array when nothing is grouped, and caches by array", () => {
    const list = [row("a"), row("b")];
    expect(leafRows(list)).toBe(list);
    expect(leafRows(list)).toBe(leafRows(list));
  });
  it("flattens groups once and reuses the result", () => {
    const list = [row("g", false, [row("a"), row("b")]), row("c")];
    const out = leafRows(list);
    expect(out.map((r) => r.id)).toEqual(["a", "b", "c"]);
    expect(leafRows(list)).toBe(out);
  });
  it("selected rows: no scan while nothing is selected, cached per selection state", () => {
    let reads = 0;
    const rows = ["a", "b", "c"].map((id) => ({ id, getIsSelected: () => (reads++, id !== "b") }));
    expect(selectedRows(rows, {})).toEqual([]);
    expect(reads).toBe(0);
    const state = { a: true, c: true };
    const first = selectedRows(rows, state);
    expect(first.map((r) => r.id)).toEqual(["a", "c"]);
    const readsAfter = reads;
    expect(selectedRows(rows, state)).toBe(first);
    expect(reads).toBe(readsAfter);
  });
});
