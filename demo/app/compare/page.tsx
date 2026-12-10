"use client";

import { AgGridReact } from "ag-grid-react";
import { AllCommunityModule, ModuleRegistry, themeQuartz, colorSchemeDark, type ColDef } from "ag-grid-community";
import { DataGrid, type GridColumnDef } from "tenag";
import { ThemeToggle } from "../_showcase/ThemeToggle";
import { useIsDark } from "../_showcase/useIsDark";

ModuleRegistry.registerModules([AllCommunityModule]);

type Row = { id: string; name: string; role: string; city: string; salary: number; age: number; active: boolean };
const cities = ["Pune", "Berlin", "Austin", "Lagos", "Osaka"];
const roles = ["Dev", "Design", "PM", "QA"];
const rows: Row[] = Array.from({ length: 300 }, (_, i) => ({
  id: String(i), name: `Person number ${i}`, role: roles[i % 4]!, city: cities[i % 5]!,
  salary: 40000 + ((i * 7919) % 90000), age: 20 + (i % 40), active: i % 3 !== 0,
}));

const agCols: ColDef<Row>[] = [
  { field: "name", flex: 1.4, filter: true, editable: true, checkboxSelection: true, headerCheckboxSelection: true },
  { field: "role", filter: true }, { field: "city", filter: true },
  { field: "salary", filter: "agNumberColumnFilter", valueFormatter: (p) => `$${p.value.toLocaleString()}` },
  { field: "age", filter: "agNumberColumnFilter" }, { field: "active" },
];
const tenCols: GridColumnDef<Row>[] = [
  { accessorKey: "name", header: "Name", size: 220, meta: { editable: true, flex: 1.4 } },
  { accessorKey: "role", header: "Role", size: 120, meta: { flex: 1 } }, { accessorKey: "city", header: "City", size: 120, meta: { flex: 1 } },
  { accessorKey: "salary", header: "Salary", size: 120, cell: (c) => `$${(c.getValue() as number).toLocaleString()}`, meta: { filterType: "number", flex: 1 } },
  { accessorKey: "age", header: "Age", size: 90, meta: { filterType: "number", flex: 1 } },
  { accessorKey: "active", header: "Active", size: 90, meta: { flex: 1 }, cell: (c) => (c.getValue() ? "Yes" : "No") },
];

const agLight = themeQuartz;
const agDark = themeQuartz.withPart(colorSchemeDark);

export default function Compare() {
  const dark = useIsDark();
  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-5 py-6" style={{ gridTemplateColumns: "minmax(0, 1fr)" }}>
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">AG Grid vs tenAG</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">Same data, same actions. One switch themes both grids.</p>
        </div>
        <ThemeToggle />
      </header>
      <section data-testid="ag" className="grid gap-2" style={{ height: 460, gridTemplateRows: "auto minmax(0, 1fr)" }}>
        <h2 className="text-sm font-semibold text-slate-500 dark:text-slate-400">AG Grid Community</h2>
        <AgGridReact<Row> theme={dark ? agDark : agLight} rowData={rows} columnDefs={agCols} rowSelection={{ mode: "multiRow" }}
          defaultColDef={{ sortable: true, resizable: true, floatingFilter: true }} getRowId={(p) => p.data.id} animateRows />
      </section>
      <section data-testid="ten" className="grid gap-2">
        <h2 className="text-sm font-semibold text-slate-500 dark:text-slate-400">tenAG</h2>
        <DataGrid data={rows} columns={tenCols} getRowId={(r) => r.id} height={420} selection="multiple" filterable cellFocus="keyboard" />
      </section>
    </div>
  );
}
