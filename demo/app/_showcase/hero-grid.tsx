"use client";

import { useMemo, useState } from "react";
import { DataGrid, type GridColumnDef } from "tenag";

type Person = { id: string; name: string; email: string; dept: string; status: string; city: string; salary: number; score: number; joined: string };

const first = ["Aarav", "Maya", "Liam", "Sofia", "Noah", "Zara", "Ethan", "Mei", "Lucas", "Amara", "Omar", "Ivy", "Kenji", "Nora", "Diego", "Priya", "Felix", "Leila", "Hugo", "Anika"];
const last = ["Sharma", "Chen", "Okafor", "Silva", "Meyer", "Tanaka", "Haddad", "Novak", "Reyes", "Larsen", "Patel", "Costa", "Kim", "Rossi", "Singh", "Mensah"];
const depts = ["Engineering", "Design", "Product", "Sales", "Support", "Finance"];
const statuses = ["Active", "Active", "Active", "Away", "Offline"];
const cities = ["Pune", "Berlin", "Austin", "Lagos", "Osaka", "Lisbon", "Toronto", "Dubai"];

function makeRows(n: number): Person[] {
  let seed = 7;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)]!;
  return Array.from({ length: n }, (_, i) => {
    const f = pick(first), l = pick(last);
    const day = new Date(Date.UTC(2016, 0, 1) + Math.floor(rnd() * 3650) * 86_400_000);
    return {
      id: String(i), name: `${f} ${l}`, email: `${f}.${l}${i % 97}@acme.dev`.toLowerCase(), dept: pick(depts), status: pick(statuses), city: pick(cities),
      salary: 42_000 + Math.floor(rnd() * 130) * 1000, score: Math.floor(rnd() * 101), joined: day.toISOString().slice(0, 10),
    };
  });
}

const hue = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 0);
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const dateText = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

const statusStyle: Record<string, string> = {
  Active: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  Away: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  Offline: "bg-slate-500/15 text-slate-600 dark:text-slate-300",
};
const dotStyle: Record<string, string> = { Active: "bg-emerald-500", Away: "bg-amber-500", Offline: "bg-slate-400" };

const columns: GridColumnDef<Person>[] = [
  {
    accessorKey: "name", header: "Employee", size: 270, meta: { flex: 2, minWidth: 240, editable: true, validate: (v: unknown) => (String(v).trim() ? null : "A name is required") },
    cell: (c) => {
      const p = c.row.original;
      return (
        <span className="flex items-center gap-3">
          <span aria-hidden className="grid h-8 w-8 flex-none place-items-center rounded-full text-xs font-semibold text-white" style={{ background: `hsl(${hue(p.name)} 55% 45%)` }}>
            {p.name.split(" ").map((w) => w[0]).join("")}
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate font-medium">{p.name}</span>
            <span className="truncate text-xs opacity-60">{p.email}</span>
          </span>
        </span>
      );
    },
  },
  { accessorKey: "dept", header: "Department", size: 150, meta: { flex: 1, minWidth: 130, filterType: "set" } },
  {
    accessorKey: "status", header: "Status", size: 130, meta: { flex: 0.9, minWidth: 120, filterType: "set" },
    cell: (c) => {
      const v = c.getValue() as string;
      return (
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${statusStyle[v]}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${dotStyle[v]}`} />
          {v}
        </span>
      );
    },
  },
  { accessorKey: "city", header: "Location", size: 130, meta: { flex: 0.9, minWidth: 110 } },
  { accessorKey: "salary", header: "Salary", size: 130, cell: (c) => <span className="tabular-nums">{usd.format(c.getValue() as number)}</span>, meta: { flex: 0.9, minWidth: 120, filterType: "number", editable: true, editor: "number" } },
  {
    accessorKey: "score", header: "Performance", size: 190, meta: { flex: 1.4, minWidth: 160, filterType: "number" },
    cell: (c) => {
      const v = c.getValue() as number;
      return (
        <span className="flex w-full items-center gap-2" title={`${v} / 100`}>
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-500/20">
            <span className="block h-full rounded-full" style={{ width: `${v}%`, background: "var(--tenag-color-primary)" }} />
          </span>
          <span className="w-7 text-right text-xs tabular-nums opacity-70">{v}</span>
        </span>
      );
    },
  },
  { accessorKey: "joined", header: "Joined", size: 180, cell: (c) => dateText.format(new Date(`${c.getValue()}T00:00:00Z`)), meta: { flex: 1, minWidth: 180, filterType: "date" } },
];

const accents = [
  { id: "indigo", color: "#4f46e5" },
  { id: "emerald", color: "#059669" },
  { id: "rose", color: "#e11d48" },
  { id: "amber", color: "#d97706" },
  { id: "slate", color: "#475569" },
] as const;

export function HeroGrid() {
  const [accent, setAccent] = useState<(typeof accents)[number]["id"]>("indigo");
  const [data, setData] = useState(() => makeRows(100_000));
  const stable = useMemo(() => columns, []);

  return (
    <div className={`accent-${accent}`} data-testid="hero-grid">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          <b className="font-semibold text-slate-900 dark:text-slate-100">100,000 rows</b>, live. Sort, filter, edit a name or salary, right-click a cell, export to Excel.
        </p>
        <div className="flex items-center gap-2" role="radiogroup" aria-label="Accent colour">
          <span className="text-xs text-slate-500 dark:text-slate-400">Accent</span>
          {accents.map((a) => (
            <button
              key={a.id}
              type="button"
              role="radio"
              aria-checked={accent === a.id}
              aria-label={a.id}
              onClick={() => setAccent(a.id)}
              className="h-5 w-5 rounded-full ring-offset-2 ring-offset-white transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-500 aria-checked:ring-2 dark:ring-offset-slate-950"
              style={{ background: a.color, ["--tw-ring-color" as string]: a.color }}
            />
          ))}
        </div>
      </div>
      <DataGrid
        data={data}
        columns={stable}
        getRowId={(r) => r.id}
        height={560}
        rowHeight={52}
        selection="multiple"
        filterable
        quickFilter
        columnChooser
        columnMenu
        contextMenu
        csvExport={{ fileName: "employees" }}
        excelExport={{ fileName: "employees", sheetName: "Employees" }}
        statusBar
        flashChanges
        pinnedStart={["name"]}
        onCellEdit={(e) => setData((d) => d.map((r) => (r.id === e.rowId ? { ...r, [e.columnId]: e.newValue } : r)))}
      />
    </div>
  );
}
