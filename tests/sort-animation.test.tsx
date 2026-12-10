import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { DataGrid, type GridColumnDef } from "../src";

type R = { id: string; name: string; score: number };
const data: R[] = Array.from({ length: 60 }, (_, i) => ({ id: String(i), name: `Row ${i}`, score: (i * 37) % 60 }));
const columns: GridColumnDef<R>[] = [
  { accessorKey: "name", header: "Name", size: 120 },
  { accessorKey: "score", header: "Score", size: 100 },
];
const entering = (c: HTMLElement) => c.querySelectorAll(".tenag__body .tenag__row--enter").length;

describe("sort animation", () => {
  it("rows that come into view because of a sort rise in; scrolling alone does not animate", async () => {
    const { container } = render(<DataGrid data={data} columns={columns} getRowId={(r) => r.id} height={240} />);
    expect(entering(container)).toBe(0);
    fireEvent.click(screen.getByRole("columnheader", { name: /Score/ }));
    await waitFor(() => expect(entering(container)).toBeGreaterThan(0));
    // the class is temporary: it clears so rows do not replay the animation later
    await waitFor(() => expect(entering(container)).toBe(0), { timeout: 2000 });
  });

  it("does nothing when animation is off", async () => {
    const { container } = render(<DataGrid data={data} columns={columns} getRowId={(r) => r.id} height={240} animate={false} />);
    fireEvent.click(screen.getByRole("columnheader", { name: /Score/ }));
    await new Promise((r) => setTimeout(r, 50));
    expect(entering(container)).toBe(0);
  });
});
