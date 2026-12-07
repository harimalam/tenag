import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { DataGrid, createTheme, type GridColumnDef } from "../src";

type P = { id: string; name: string; age: number };
const data: P[] = [
  { id: "1", name: "Cara", age: 30 },
  { id: "2", name: "Abe", age: 50 },
  { id: "3", name: "Bo", age: 20 },
];
const columns: GridColumnDef<P>[] = [
  { accessorKey: "name", header: "Name", size: 160 },
  { accessorKey: "age", header: "Age", size: 80 },
];

describe("createTheme", () => {
  it("maps tokens to --tenag css vars", () => {
    expect(createTheme({ colorPrimary: "red", rowHeight: "30px" })).toEqual({
      "--tenag-color-primary": "red",
      "--tenag-row-height": "30px",
    });
  });
});

describe("DataGrid", () => {
  it("renders headers and shows empty state", () => {
    render(<DataGrid data={[]} columns={columns} emptyMessage="Nothing" />);
    expect(screen.getByText("Name")).toBeTruthy();
    expect(screen.getByText("Nothing")).toBeTruthy();
  });

  it("sorts when a sortable header is clicked", () => {
    const { container } = render(<DataGrid data={data} columns={columns} getRowId={(r) => r.id} />);
    fireEvent.click(screen.getByText("Name"));
    const header = container.querySelector('[role="columnheader"]');
    expect(header?.getAttribute("aria-sort")).toBe("ascending");
  });
});
