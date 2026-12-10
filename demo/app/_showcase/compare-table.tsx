type Cell = "yes" | "no" | "part" | string;
const rows: { feature: string; ten: Cell; community: Cell; enterprise: Cell }[] = [
  { feature: "License", ten: "MIT", community: "MIT", enterprise: "Commercial" },
  { feature: "Price", ten: "Free", community: "Free", enterprise: "Paid, per developer" },
  { feature: "License key / watermark", ten: "None", community: "None", enterprise: "Required" },
  { feature: "Sort, filter, paging, editing, pinning, resizing", ten: "yes", community: "yes", enterprise: "yes" },
  { feature: "Row and column virtualization, spanning, full-width rows", ten: "yes", community: "yes", enterprise: "yes" },
  { feature: "Row grouping and aggregation", ten: "yes", community: "no", enterprise: "yes" },
  { feature: "Pivot tables", ten: "yes", community: "no", enterprise: "yes" },
  { feature: "Excel (.xlsx) export", ten: "yes", community: "no", enterprise: "yes" },
  { feature: "Range selection, fill handle, clipboard", ten: "yes", community: "no", enterprise: "yes" },
  { feature: "Master/detail and tree data", ten: "yes", community: "no", enterprise: "yes" },
  { feature: "Set filter and advanced filter", ten: "yes", community: "no", enterprise: "yes" },
  { feature: "Integrated charts", ten: "part", community: "no", enterprise: "yes" },
  { feature: "Server-side grouping and aggregation", ten: "no", community: "no", enterprise: "yes" },
  { feature: "Tool panel sidebar", ten: "no", community: "no", enterprise: "yes" },
  { feature: "Frameworks", ten: "React / Next.js", community: "Many", enterprise: "Many" },
  { feature: "Maturity", ten: "Young (0.x)", community: "Years in production", enterprise: "Years in production" },
];

function Mark({ v, accent }: { v: Cell; accent?: boolean }) {
  if (v === "yes") return <span aria-label="Yes" className={`inline-grid h-6 w-6 place-items-center rounded-full text-sm font-bold ${accent ? "bg-indigo-600 text-white" : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"}`}>✓</span>;
  if (v === "no") return <span aria-label="No" className="inline-grid h-6 w-6 place-items-center rounded-full bg-slate-500/10 text-sm text-slate-400">–</span>;
  if (v === "part") return <span aria-label="Partly" className="inline-grid h-6 min-w-6 place-items-center rounded-full bg-amber-500/15 px-2 text-xs font-medium text-amber-700 dark:text-amber-300">basic</span>;
  return <span className="text-sm">{v}</span>;
}

export function CompareTable() {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
      <table className="w-full min-w-[640px] border-collapse text-left">
        <caption className="sr-only">tenAG compared with AG Grid Community and AG Grid Enterprise</caption>
        <thead>
          <tr className="bg-slate-50 text-sm dark:bg-slate-900">
            <th scope="col" className="px-4 py-3 font-medium text-slate-500 dark:text-slate-400">Feature</th>
            <th scope="col" className="px-4 py-3 text-center font-semibold text-indigo-600 dark:text-indigo-300">tenAG</th>
            <th scope="col" className="px-4 py-3 text-center font-medium">AG Grid Community</th>
            <th scope="col" className="px-4 py-3 text-center font-medium">AG Grid Enterprise</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.feature} className="border-t border-slate-200 dark:border-slate-800">
              <th scope="row" className="px-4 py-3 text-sm font-normal">{r.feature}</th>
              <td className="bg-indigo-500/5 px-4 py-3 text-center"><Mark v={r.ten} accent /></td>
              <td className="px-4 py-3 text-center"><Mark v={r.community} /></td>
              <td className="px-4 py-3 text-center"><Mark v={r.enterprise} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
