"use client";

import { useEffect, useRef, useState } from "react";
import type { Column, RowData } from "@tanstack/react-table";
import type { GridFeatures } from "./features";
import { getMeta } from "./filters";
import type { ResolvedGridLocale } from "./locale";
import type { GridTable } from "./useGrid";

const MAX_VALUES = 2000;

/** Excel-style checklist filter: pick the distinct values to keep. Filter value = string[] (undefined = all). */
export function SetFilter<T extends RowData>({
  column, table, locale,
}: { column: Column<GridFeatures, T, unknown>; table: GridTable<T>; locale: ResolvedGridLocale }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const selected = column.getFilterValue() as string[] | undefined;
  const header = typeof column.columnDef.header === "string" ? column.columnDef.header : column.id;

  const values = open
    ? (() => {
        const fromMeta = getMeta(column.columnDef).options?.map((o) => (typeof o === "string" ? o : o.value));
        if (fromMeta) return fromMeta;
        const set = new Set<string>();
        for (const r of table.getCoreRowModel().rows) {
          set.add(String(r.getValue(column.id) ?? ""));
          if (set.size >= MAX_VALUES) break;
        }
        return [...set].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
      })()
    : [];

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!panel.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    document.addEventListener("mousedown", away, true);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away, true); document.removeEventListener("keydown", esc); };
  }, [open]);

  const shown = values.filter((v) => v.toLowerCase().includes(q.toLowerCase()));
  const isOn = (v: string) => (selected ? selected.includes(v) : true);
  const toggle = (v: string) => {
    const base = selected ?? values;
    const next = base.includes(v) ? base.filter((x) => x !== v) : [...base, v];
    column.setFilterValue(next.length === values.length ? undefined : next);
  };

  return (
    <>
      <button
        ref={btn}
        type="button"
        className="tenag__finput tenag__setbtn"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${locale.filterBy} ${header}`}
        onClick={() => {
          const r = btn.current!.getBoundingClientRect();
          setPos({ x: r.left, y: r.bottom + 2 });
          setOpen((o) => !o);
        }}
      >
        {selected ? `${selected.length} ${locale.setSelected}` : locale.all}
      </button>
      {open && (
        <div ref={panel} className="tenag__setpanel" role="dialog" aria-label={`${locale.filterBy} ${header}`} style={{ left: pos.x, top: pos.y }}>
          <input className="tenag__finput" type="search" autoFocus aria-label={locale.searchValues} placeholder={locale.searchValues} value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="tenag__setactions">
            <button type="button" className="tenag__link" onClick={() => column.setFilterValue(undefined)}>{locale.setSelectAll}</button>
            <button type="button" className="tenag__link" onClick={() => column.setFilterValue([])}>{locale.clearAll}</button>
          </div>
          <div className="tenag__setlist" role="group" aria-label={header}>
            {shown.map((v) => (
              <label key={v} className="tenag__menu-item">
                <input type="checkbox" checked={isOn(v)} onChange={() => toggle(v)} />
                {v === "" ? "(blank)" : v}
              </label>
            ))}
            {shown.length === 0 && <div className="tenag__setempty">{locale.noRows}</div>}
          </div>
        </div>
      )}
    </>
  );
}
