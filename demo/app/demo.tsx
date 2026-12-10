"use client";

import { useRef, useState } from "react";
import { DataGrid, ThemeProvider, useGridStatePersistence, type GridApi, type GridColumnDef } from "tenag";

type Person = { id: string; name: string; role: string; age: number; city: string; salary: number; active: boolean };

const cities = ["Pune", "Berlin", "Austin", "Lagos", "Osaka"];
const roles = ["Dev", "Design", "PM", "QA"];
const makeRows = (n: number): Person[] =>
  Array.from({ length: n }, (_, i) => ({
    id: String(i),
    name: i % 7 === 0 ? `Person number ${i} with a much longer description that wraps when auto row height is enabled` : `Person number ${i}`,
    role: roles[i % 4]!,
    age: 20 + (i % 40),
    city: cities[i % cities.length]!,
    salary: 40000 + ((i * 7919) % 90000),
    active: i % 3 !== 0,
  }));

const flatColumns: GridColumnDef<Person>[] = [
  { accessorKey: "name", header: "Name", size: 200, meta: { headerTooltip: "Full name", editable: true, validate: (v: unknown) => (String(v).trim() ? null : "Name is required") } },
  { accessorKey: "role", header: "Role", size: 120, meta: { editable: true, editor: "select", options: roles } },
  { accessorKey: "salary", header: "Salary", size: 120, cell: (c) => `$${(c.getValue() as number).toLocaleString()}`, meta: { filterType: "number", editable: true, editor: "number" } },
  { accessorKey: "age", header: "Age", size: 90, meta: { filterType: "number" } },
  { accessorKey: "city", header: "City", size: 140 },
  { accessorKey: "active", header: "Active", size: 90, cell: (c) => (c.getValue() ? "Yes" : "No"), meta: { filterType: "boolean", editable: true, editor: "checkbox" } },
];

const groupedColumns: GridColumnDef<Person>[] = [
  flatColumns[0]!,
  { id: "work", header: "Work", columns: [flatColumns[1]!, flatColumns[2]!] },
  { id: "personal", header: "Personal", columns: [flatColumns[3]!, flatColumns[4]!, flatColumns[5]!] },
];

const btn = "rounded border px-3 py-1 text-sm hover:bg-slate-100 dark:hover:bg-slate-800";

export function Demo() {
  const [dark, setDark] = useState(false);
  const [emerald, setEmerald] = useState(false);
  const [grouped, setGrouped] = useState(false);
  const [rowDrag, setRowDrag] = useState(false);
  const [autoH, setAutoH] = useState(false);
  const [paged, setPaged] = useState(false);
  const [rtl, setRtl] = useState(false);
  const [data, setData] = useState(() => makeRows(100_000));
  const api = useRef<GridApi>(null);
  const persist = useGridStatePersistence("tenag-playground");

  return (
    <div className={dark ? "dark" : ""}>
      <div className="mb-3 flex flex-wrap gap-2">
        <button className={btn} onClick={() => setDark((d) => !d)}>Toggle dark</button>
        <button className={btn} onClick={() => setEmerald((d) => !d)}>Toggle brand</button>
        <button className={btn} onClick={() => setGrouped((g) => !g)}>{grouped ? "Flat columns" : "Column groups"}</button>
        <button className={btn} onClick={() => setRowDrag((v) => !v)}>Row drag: {rowDrag ? "on" : "off"}</button>
        <button className={btn} onClick={() => setAutoH((v) => !v)}>Auto row height: {autoH ? "on" : "off"}</button>
        <button className={btn} onClick={() => setPaged((v) => !v)}>Pagination: {paged ? "on" : "off"}</button>
        <button className={btn} onClick={() => setRtl((v) => !v)}>RTL: {rtl ? "on" : "off"}</button>
        <button className={btn} onClick={() => api.current?.autoSizeColumns()}>Auto-size columns</button>
        <button className={btn} onClick={() => api.current?.scrollToRow(50_000, "center")}>Scroll to row 50,000</button>
        <button className={btn} onClick={() => api.current?.getSelectedRowIds().forEach((id) => api.current?.pinRow(id, "top"))}>Pin selected to top</button>
        <button className={btn} onClick={() => api.current?.undo()}>Undo</button>
        <button className={btn} onClick={() => api.current?.redo()}>Redo</button>
        <button className={btn} onClick={() => { api.current?.resetState(); persist.reset(); }}>Reset</button>
      </div>
      <p className="mb-3 text-sm text-slate-500">
        Click a cell, then use arrow keys · Enter/F2 or just type to edit · Esc cancels · Ctrl+Z / Ctrl+Y undo/redo · Ctrl+C copies · Shift+click headers = multi-sort ·
        drag ⠿ to reorder · number filters take <code>&gt;30</code>, <code>10-20</code> · state (sort, filters, columns) is saved in localStorage.
      </p>
      <ThemeProvider className={emerald ? "brand-emerald" : ""}>
        <DataGrid
          key={`${grouped}-${rowDrag}-${autoH}-${paged}`}
          ref={api}
          data={data}
          columns={grouped ? groupedColumns : flatColumns}
          getRowId={(r) => r.id}
          dir={rtl ? "rtl" : "ltr"}
          pinnedStart={["name"]}
          pinnedBottomRows={["99999"]}
          columnChooser
          quickFilter
          filterable
          csvExport={{ fileName: "people" }}
          selection="multiple"
          reorderableColumns={!grouped}
          rowDrag={rowDrag}
          autoRowHeight={autoH}
          pagination={paged ? { pageSize: 50, pageSizes: [25, 50, 100, 500] } : false}
          flashChanges
          cellTooltips
          striped
          height={560}
          rowClass={(r) => (r.age > 55 ? "font-semibold" : undefined)}
          initialState={persist.initialState}
          onStateChange={persist.onStateChange}
          onCellEdit={(e) => setData((d) => d.map((r) => (r.id === e.rowId ? { ...r, [e.columnId]: e.newValue } : r)))}
          onRowReorder={({ fromIndex, toIndex }) =>
            setData((d) => { const n = d.slice(); n.splice(toIndex, 0, n.splice(fromIndex, 1)[0]!); return n; })
          }
        />
      </ThemeProvider>
    </div>
  );
}
