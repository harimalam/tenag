"use client";

import { useEffect, useRef, useState } from "react";
import type { RowData } from "@tanstack/react-table";
import type { ResolvedGridLocale } from "./locale";
import type { GridTable } from "./useGrid";

export function ColumnChooser<T extends RowData>({ table, locale }: { table: GridTable<T>; locale: ResolvedGridLocale }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);

  const columns = table.getAllLeafColumns().filter((c) => c.getCanHide());
  return (
    <div className="tenag__chooser" ref={ref}>
      <button type="button" className="tenag__btn" aria-haspopup="true" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {locale.columns}
      </button>
      {open && (
        <div className="tenag__menu" role="group" aria-label={locale.columns}>
          {columns.map((c) => (
            <label key={c.id} className="tenag__menu-item">
              <input type="checkbox" checked={c.getIsVisible()} onChange={c.getToggleVisibilityHandler()} />
              {typeof c.columnDef.header === "string" ? c.columnDef.header : c.id}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
