import { createRef } from "react";
import { render, screen, act } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { DataGrid, type GridApi, type GridColumnDef } from "../src";

type P = { id: string; name: string };
const data: P[] = Array.from({ length: 6 }, (_, i) => ({ id: String(i), name: `n${i}` }));
const columns: GridColumnDef<P>[] = [{ accessorKey: "name", header: "Name", size: 120 }];
const get = (id: string) => (id ? id : "");

describe("pinned rows", () => {
  it("renders top and bottom pinned rows outside the virtual body", () => {
    const { container } = render(
      <DataGrid data={data} columns={columns} getRowId={(r) => get(r.id)} pinnedTopRows={["2"]} pinnedBottomRows={["5"]} />,
    );
    const top = container.querySelector(".tenag__pinned--top")!;
    const bottom = container.querySelector(".tenag__pinned--bottom")!;
    expect(top.textContent).toBe("n2");
    expect(bottom.textContent).toBe("n5");
    // pinned rows are removed from the scrolling body
    expect(container.querySelector(".tenag__body")!.textContent).not.toContain("n2");
  });

  it("pins and unpins through the api", () => {
    const ref = createRef<GridApi>();
    const { container } = render(<DataGrid ref={ref} data={data} columns={columns} getRowId={(r) => r.id} />);
    expect(container.querySelector(".tenag__pinned--top")).toBeNull();
    act(() => ref.current!.pinRow("1", "top"));
    expect(container.querySelector(".tenag__pinned--top")!.textContent).toBe("n1");
    act(() => ref.current!.pinRow("1", false));
    expect(container.querySelector(".tenag__pinned--top")).toBeNull();
  });
});

describe("row options", () => {
  it("auto row height uses min-height instead of fixed height", () => {
    const { container } = render(<DataGrid data={data} columns={columns} autoRowHeight rowHeight={30} />);
    const row = container.querySelector(".tenag__body .tenag__row") as HTMLElement;
    expect(row.className).toContain("tenag__row--auto");
    expect(row.style.minHeight).toBe("30px");
    expect(row.style.height).toBe("");
  });

  it("row drag adds a handle column", () => {
    render(<DataGrid data={data} columns={columns} rowDrag />);
    expect(screen.getAllByLabelText("Drag to reorder row").length).toBeGreaterThan(0);
  });
});
