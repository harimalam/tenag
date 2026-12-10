import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { DataGrid, type GridColumnDef } from "../src";

type R = { id: string; name: string; n: number };
const cols: GridColumnDef<R>[] = [{ accessorKey: "name", header: "Name", size: 150 }, { accessorKey: "n", header: "N", size: 80 }];
const mk = (ids: number[]): R[] => ids.map((i) => ({ id: String(i), name: `r${i}`, n: i }));
const props = { columns: cols, getRowId: (r: R) => r.id };

describe("animations", () => {
  it("added rows fade in, removed rows leave a fading ghost, both clear afterwards", async () => {
    const { container, rerender } = render(<DataGrid {...props} data={mk([1, 2, 3, 4])} />);
    expect(container.querySelector(".tenag__row--enter")).toBeNull();
    rerender(<DataGrid {...props} data={mk([1, 2, 3, 4, 5])} />);
    expect(container.querySelectorAll(".tenag__row--enter").length).toBe(1);
    rerender(<DataGrid {...props} data={mk([1, 3, 4, 5])} />);
    expect(container.querySelectorAll(".tenag__row--exit").length).toBe(1);
    expect(container.querySelector(".tenag__row--exit")!.getAttribute("aria-hidden")).toBe("true");
    await new Promise((r) => setTimeout(r, 650));
    expect(container.querySelector(".tenag__row--exit")).toBeNull();
    expect(container.querySelector(".tenag__row--enter")).toBeNull();
  });
  it("a full replacement (page change) does not animate", () => {
    const { container, rerender } = render(<DataGrid {...props} data={mk([1, 2, 3, 4])} />);
    rerender(<DataGrid {...props} data={mk([11, 12, 13, 14])} />);
    expect(container.querySelector(".tenag__row--enter")).toBeNull();
    expect(container.querySelector(".tenag__row--exit")).toBeNull();
  });
  it("animate={false} disables everything", () => {
    const { container, rerender } = render(<DataGrid {...props} animate={false} data={mk([1, 2, 3, 4])} />);
    rerender(<DataGrid {...props} animate={false} data={mk([1, 2, 3, 4, 5])} />);
    expect(container.querySelector(".tenag__row--enter")).toBeNull();
    expect(container.querySelector(".tenag--animated")).toBeNull();
  });
});
