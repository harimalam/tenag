import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi } from "vitest";
import { DataGrid, type GridColumnDef } from "../src";
import {
  applyRowTransaction, applyToQueryData, useGridQuery, useGridInfiniteQuery, useOptimisticCellEdit, type PageResult,
} from "../src/query";

type P = { id: string; name: string; age: number };
const all: P[] = Array.from({ length: 95 }, (_, i) => ({ id: String(i), name: `n${String(i).padStart(2, "0")}`, age: i }));
const columns: GridColumnDef<P>[] = [
  { accessorKey: "name", header: "Name", size: 120, meta: { editable: true } },
  { accessorKey: "age", header: "Age", size: 80, meta: { filterType: "number" } },
];
const getId = (r: P) => r.id;
const wrap = (client: QueryClient) => ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
const newClient = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });
const names = (c: HTMLElement) => [...c.querySelectorAll(".tenag__body .tenag__row")].map((r) => r.querySelector('[role="gridcell"]')!.textContent);

describe("transactions (pure)", () => {
  it("adds, updates and removes rows", () => {
    const rows = [{ id: "1", name: "a", age: 1 }, { id: "2", name: "b", age: 2 }];
    expect(applyRowTransaction(rows, { remove: ["1"] }, getId).map(getId)).toEqual(["2"]);
    expect(applyRowTransaction(rows, { update: [{ id: "2", name: "B" }] }, getId)[1]!.name).toBe("B");
    expect(applyRowTransaction(rows, { add: [{ id: "9", name: "z", age: 9 }], addIndex: "end" }, getId).map(getId)).toEqual(["1", "2", "9"]);
  });

  it("keeps rowCount in sync for paged and infinite cache shapes", () => {
    const paged = { rows: [{ id: "1", name: "a", age: 1 }], rowCount: 10 };
    expect((applyToQueryData(paged, { add: [{ id: "2", name: "b", age: 2 }] }, getId) as typeof paged).rowCount).toBe(11);
    const inf = { pages: [{ rows: [{ id: "1", name: "a", age: 1 }], rowCount: 10 }, { rows: [{ id: "3", name: "c", age: 3 }], rowCount: 10 }], pageParams: [0, 1] };
    const out = applyToQueryData(inf, { remove: ["3"] }, getId) as typeof inf;
    expect(out.pages[1]!.rows).toHaveLength(0);
    expect(out.pages[0]!.rowCount).toBe(9);
  });
});

describe("useGridQuery", () => {
  function Paged({ fetcher }: { fetcher: (s: any) => Promise<PageResult<P>> }) {
    const { gridProps } = useGridQuery<P>({ queryKey: ["people"], queryFn: fetcher, pageSize: 10 });
    return <DataGrid {...gridProps} columns={columns} getRowId={getId} filterable filterDebounce={0} />;
  }
  const fetcher = vi.fn(async ({ sorting, columnFilters, pagination }: any) => {
    let rows = all.slice();
    for (const f of columnFilters) if (f.id === "name") rows = rows.filter((r) => r.name.includes(String(f.value)));
    if (sorting[0]) rows.sort((a, b) => (a.name < b.name ? -1 : 1) * (sorting[0].desc ? -1 : 1));
    const start = pagination.pageIndex * pagination.pageSize;
    return { rows: rows.slice(start, start + pagination.pageSize), rowCount: rows.length };
  });

  it("fetches pages, sorts and filters on the server and resets to page 1", async () => {
    const { container } = render(<Paged fetcher={fetcher} />, { wrapper: wrap(newClient()) });
    await waitFor(() => expect(names(container)[0]).toBe("n00"));
    expect(screen.getByText("1–10 of 95")).toBeTruthy();
    fireEvent.click(screen.getByLabelText("Next page"));
    await waitFor(() => expect(names(container)[0]).toBe("n10"));
    fireEvent.click(screen.getByText("Name"));
    fireEvent.click(screen.getByText("Name"));
    await waitFor(() => expect(names(container)[0]).toBe("n94"));
    fireEvent.change(screen.getByLabelText("Filter Name"), { target: { value: "n9" } });
    await waitFor(() => expect(screen.getByText("1–5 of 5")).toBeTruthy());
    expect(fetcher.mock.calls.at(-1)![0].pagination.pageIndex).toBe(0);
  });
});

describe("useGridInfiniteQuery", () => {
  it("loads more pages when scrolled to the end", async () => {
    const fetchPage = vi.fn(async ({ offset, limit }: any) => ({ rows: all.slice(offset, offset + limit), rowCount: all.length }));
    function Inf() {
      const { gridProps } = useGridInfiniteQuery<P>({ queryKey: ["inf"], queryFn: fetchPage, pageSize: 20 });
      return <DataGrid {...gridProps} columns={columns} getRowId={getId} height={200} />;
    }
    render(<Inf />, { wrapper: wrap(newClient()) });
    // jsdom viewport is fixed (400px) so the last rendered rows are within the threshold and keep pulling pages
    await waitFor(() => expect(fetchPage.mock.calls.length).toBeGreaterThan(1));
    expect(fetchPage.mock.calls[1]![0].offset).toBe(20);
  });
});

describe("useOptimisticCellEdit", () => {
  const setup = (mutationFn: (e: any) => Promise<unknown>) => {
    const client = newClient();
    client.setQueryData(["people", "x"], { rows: all.slice(0, 3), rowCount: 3 });
    function H() {
      const { onCellEdit } = useOptimisticCellEdit<P>({ queryKey: ["people"], getRowId: getId, mutationFn, invalidate: false });
      return <DataGrid data={(client.getQueryData(["people", "x"]) as any).rows} columns={columns} getRowId={getId} onCellEdit={onCellEdit} />;
    }
    return { client, H };
  };

  it("updates the cache immediately and keeps it on success", async () => {
    const save = vi.fn(async () => ({}));
    const { client, H } = setup(save);
    render(<H />, { wrapper: wrap(client) });
    await act(async () => { client.getMutationCache(); });
    // drive the hook through the grid's edit path
    const { container } = render(<H />, { wrapper: wrap(client) });
    fireEvent.keyDown(container.querySelector('[role="grid"]')!, { key: "ArrowDown" });
    fireEvent.keyDown(container.querySelector('[role="grid"]')!, { key: "Enter" });
    const input = container.querySelector("input.tenag__editor") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "edited" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(save).toHaveBeenCalled());
    expect((client.getQueryData(["people", "x"]) as any).rows[0].name).toBe("edited");
  });

  it("rolls back when the save fails", async () => {
    const { client, H } = setup(async () => { throw new Error("nope"); });
    const { container } = render(<H />, { wrapper: wrap(client) });
    fireEvent.keyDown(container.querySelector('[role="grid"]')!, { key: "ArrowDown" });
    fireEvent.keyDown(container.querySelector('[role="grid"]')!, { key: "Enter" });
    const input = container.querySelector("input.tenag__editor") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "bad" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect((client.getQueryData(["people", "x"]) as any).rows[0].name).toBe("n00"));
  });
});
