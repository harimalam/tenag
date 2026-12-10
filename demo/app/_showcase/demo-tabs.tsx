"use client";

import { useId, useState, type ComponentType } from "react";
import { GroupDemo } from "../group-demo";
import { AnalyticsDemo } from "../analytics-demo";
import { EnterpriseDemo } from "../enterprise-demo";
import { ServerDemo } from "../server-demo";
import { TotalsDemo } from "../totals-demo";
import { SpanDemo } from "../span-demo";
import { FullWidthDemo } from "../fullwidth-demo";
import { FlexDemo } from "../flex-demo";
import { WideDemo } from "../wide-demo";

const tabs: { id: string; label: string; blurb: string; Demo: ComponentType }[] = [
  { id: "group", label: "Grouping", blurb: "Group by any column, aggregate sums and averages, expand with the keyboard.", Demo: GroupDemo },
  { id: "pivot", label: "Pivot & charts", blurb: "Pivot columns per quarter and chart the visible rows.", Demo: AnalyticsDemo },
  { id: "sheet", label: "Spreadsheet & tree", blurb: "Range selection, fill handle, tree data and master/detail.", Demo: EnterpriseDemo },
  { id: "server", label: "Server data", blurb: "TanStack Query hooks: paging, infinite scroll, optimistic edits and 100k-row block loading.", Demo: ServerDemo },
  { id: "totals", label: "Totals", blurb: "A pinned footer that follows filters, the page or the selection.", Demo: TotalsDemo },
  { id: "span", label: "Spanning", blurb: "Merge cells across rows and columns.", Demo: SpanDemo },
  { id: "full", label: "Full-width rows", blurb: "Section headers and detail rows that ignore the column grid.", Demo: FullWidthDemo },
  { id: "flex", label: "Flex columns", blurb: "Columns that share the free width by weight.", Demo: FlexDemo },
  { id: "wide", label: "500 columns", blurb: "Column virtualization keeps very wide grids fast.", Demo: WideDemo },
];

/** Shows one demo at a time, so the page only mounts the grid you are looking at. */
export function DemoTabs() {
  const [active, setActive] = useState(tabs[0]!.id);
  const base = useId();
  const current = tabs.find((t) => t.id === active)!;
  const move = (dir: number) => {
    const i = tabs.findIndex((t) => t.id === active);
    const next = tabs[(i + dir + tabs.length) % tabs.length]!;
    setActive(next.id);
    document.getElementById(`${base}-tab-${next.id}`)?.focus();
  };

  return (
    <div>
      <div
        role="tablist"
        aria-label="Feature demos"
        className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-2"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") { e.preventDefault(); move(1); }
          if (e.key === "ArrowLeft") { e.preventDefault(); move(-1); }
        }}
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            id={`${base}-tab-${t.id}`}
            role="tab"
            type="button"
            aria-selected={active === t.id}
            aria-controls={`${base}-panel`}
            tabIndex={active === t.id ? 0 : -1}
            onClick={() => setActive(t.id)}
            className="whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 aria-selected:bg-slate-900 aria-selected:text-white dark:text-slate-300 dark:hover:bg-slate-800 dark:aria-selected:bg-white dark:aria-selected:text-slate-900"
          >
            {t.label}
          </button>
        ))}
      </div>
      <p className="mb-4 mt-2 text-sm text-slate-600 dark:text-slate-400">{current.blurb}</p>
      <div id={`${base}-panel`} role="tabpanel" aria-labelledby={`${base}-tab-${active}`} key={active}>
        <current.Demo />
      </div>
    </div>
  );
}
