import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { DataGrid, type GridColumnDef } from "../src";

type P = { id: string; name: string; age: number };
const data: P[] = [{ id: "1", name: "B", age: 2 }, { id: "2", name: "A", age: 1 }];
const columns: GridColumnDef<P>[] = [
  { accessorKey: "name", header: "Name", size: 120 },
  { accessorKey: "age", header: "Age", size: 80 },
];
const headers = (c: HTMLElement) => [...c.querySelectorAll('[role="columnheader"]')].map((h) => h.textContent);

describe("column features", () => {
  it("hides initial hiddenColumns and toggles through the chooser", () => {
    const { container } = render(<DataGrid data={data} columns={columns} hiddenColumns={["age"]} columnChooser />);
    expect(headers(container)).toEqual(["Name"]);
    fireEvent.click(screen.getByText("Columns"));
    fireEvent.click(screen.getByLabelText("Age"));
    expect(headers(container)).toEqual(["Name", "Age"]);
  });

  it("supports multi-sort with shift+click and shows sort order", () => {
    const { container } = render(<DataGrid data={data} columns={columns} />);
    fireEvent.click(screen.getByText("Name"));
    fireEvent.click(screen.getByText("Age"), { shiftKey: true });
    const sorts = [...container.querySelectorAll('[role="columnheader"]')].map((h) => h.getAttribute("aria-sort"));
    expect(sorts).toEqual(["ascending", "ascending"]);
    expect(container.querySelectorAll(".tenag__sort sup")).toHaveLength(2);
  });

  it("renders multi-level column groups", () => {
    const grouped: GridColumnDef<P>[] = [
      { id: "person", header: "Person", columns: columns },
    ];
    const { container } = render(<DataGrid data={data} columns={grouped} />);
    expect(container.querySelectorAll(".tenag__hrow")).toHaveLength(2);
    expect(headers(container)).toContain("Person");
  });
});
