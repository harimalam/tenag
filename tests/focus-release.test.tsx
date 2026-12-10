import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { DataGrid, type GridColumnDef } from "../src";

type R = { id: string; name: string };
const data: R[] = [{ id: "1", name: "Alice" }, { id: "2", name: "Bob" }];
const columns: GridColumnDef<R>[] = [{ accessorKey: "name", header: "Name", size: 120, meta: { editable: true } }];

function setup() {
  const view = render(
    <div>
      <button>outside</button>
      <DataGrid data={data} columns={columns} getRowId={(r) => r.id} height={300} rangeSelection />
    </div>,
  );
  const cell = screen.getByText("Alice");
  fireEvent.mouseDown(cell);
  fireEvent.focus(view.container.querySelector(".tenag__grid")!);
  return { ...view, grid: view.container.querySelector(".tenag__grid") as HTMLElement };
}
const focused = (c: HTMLElement) => c.querySelectorAll(".tenag__cell--focused").length;

describe("focus release", () => {
  it("highlights the clicked cell", () => {
    const { container } = setup();
    expect(focused(container)).toBe(1);
  });

  it("clears the highlight when focus moves outside the grid", () => {
    const { container, grid } = setup();
    fireEvent.blur(grid, { relatedTarget: screen.getByText("outside") });
    expect(focused(container)).toBe(0);
  });

  it("clears the highlight when the click lands on a non-focusable area (no related target)", () => {
    const { container, grid } = setup();
    fireEvent.blur(grid, { relatedTarget: null });
    expect(focused(container)).toBe(0);
  });

  it("keeps the highlight while focus moves within the grid", () => {
    const { container, grid } = setup();
    fireEvent.blur(grid, { relatedTarget: container.querySelector(".tenag__viewport") });
    expect(focused(container)).toBe(1);
  });
});

describe("cellFocus", () => {
  const rows = [{ id: "1", n: "a" }, { id: "2", n: "b" }];
  const cols: GridColumnDef<{ id: string; n: string }>[] = [{ accessorKey: "n", header: "N", size: 100 }];
  const grid = (c: HTMLElement) => c.querySelector<HTMLElement>(".tenag__grid")!;

  it("is always on by default, and keyboard mode hides the box after a mouse click only", () => {
    const { container, rerender } = render(<DataGrid data={rows} columns={cols} getRowId={(r) => r.id} height={300} />);
    expect(grid(container).dataset.cellFocus).toBeUndefined();
    rerender(<DataGrid data={rows} columns={cols} getRowId={(r) => r.id} height={300} cellFocus="keyboard" />);
    expect(grid(container).dataset.cellFocus).toBe("keyboard");
    fireEvent.pointerDown(grid(container));
    expect(grid(container).dataset.input).toBe("pointer");
    fireEvent.keyDown(grid(container), { key: "ArrowDown" });
    expect(grid(container).dataset.input).toBeUndefined();
  });
  it("none sets the attribute", () => {
    const { container } = render(<DataGrid data={rows} columns={cols} getRowId={(r) => r.id} height={300} cellFocus="none" />);
    expect(grid(container).dataset.cellFocus).toBe("none");
  });
});
