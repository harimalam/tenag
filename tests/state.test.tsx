import { createRef } from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { DataGrid, type GridApi, type GridColumnDef } from "../src";

type P = { id: string; name: string };
const data: P[] = [{ id: "1", name: "B" }, { id: "2", name: "A" }];
const columns: GridColumnDef<P>[] = [{ accessorKey: "name", header: "Name", size: 120 }];

describe("grid state", () => {
  it("reports state changes via onStateChange", () => {
    const onStateChange = vi.fn();
    render(<DataGrid data={data} columns={columns} onStateChange={onStateChange} />);
    fireEvent.click(screen.getByText("Name"));
    expect(onStateChange).toHaveBeenCalled();
    expect(onStateChange.mock.calls.at(-1)![0].sorting).toEqual([{ id: "name", desc: false }]);
  });

  it("honours controlled sorting", () => {
    const { container } = render(
      <DataGrid data={data} columns={columns} state={{ sorting: [{ id: "name", desc: true }] }} />,
    );
    expect(container.querySelector('[role="columnheader"]')?.getAttribute("aria-sort")).toBe("descending");
  });

  it("exposes an imperative api", () => {
    const ref = createRef<GridApi>();
    render(<DataGrid ref={ref} data={data} columns={columns} />);
    act(() => ref.current!.setState({ sorting: [{ id: "name", desc: false }] }));
    expect(ref.current!.getState().sorting).toHaveLength(1);
    act(() => ref.current!.resetState());
    expect(ref.current!.getState().sorting).toHaveLength(0);
  });
});
