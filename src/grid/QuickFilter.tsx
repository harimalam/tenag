"use client";

import { useEffect, useRef, useState } from "react";
import type { RowData } from "@tanstack/react-table";
import type { ResolvedGridLocale } from "./locale";
import type { GridTable } from "./useGrid";

export function QuickFilter<T extends RowData>({
  table, locale, debounce,
}: { table: GridTable<T>; locale: ResolvedGridLocale; debounce: number }) {
  const external = (table.state.globalFilter as string | undefined) ?? "";
  const [value, setValue] = useState(external);
  const sent = useRef(external); // see FilterRow: ignore our own echo, follow outside changes
  useEffect(() => {
    if (external !== sent.current) { sent.current = external; setValue(external); }
  }, [external]);
  useEffect(() => {
    if (value === sent.current) return;
    const t = setTimeout(() => { sent.current = value; table.setGlobalFilter(value); }, debounce);
    return () => clearTimeout(t);
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <input
      type="search"
      className="tenag__search"
      placeholder={locale.quickFilter}
      aria-label={locale.quickFilter}
      value={value}
      onChange={(e) => setValue(e.target.value)}
    />
  );
}
