"use client";

import type { Row, RowData } from "@tanstack/react-table";
import type { GridFeatures } from "./features";
import { getMeta } from "./filters";
import type { GridLocale } from "./locale";
import type { GridTable } from "./useGrid";

export interface StatusBarOptions {
  /** Column whose values are summed over the selected rows ("Selected total"). */
  selectedTotalColumn?: string;
  /** Row count to show in server mode (defaults to the loaded rows). */
  rowCount?: number;
}

type R<T extends RowData> = Row<GridFeatures, T>;
const leaves = <T extends RowData>(list: R<T>[]): R<T>[] => list.flatMap((r) => (r.getIsGrouped() ? leaves(r.subRows as R<T>[]) : [r]));
const fmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export function StatusBar<T extends RowData>({
  table, locale, options, serverRowCount,
}: { table: GridTable<T>; locale: GridLocale; options: StatusBarOptions; serverRowCount?: number }) {
  const all = leaves(table.getCoreRowModel().rows as R<T>[]).length;
  const filtered = leaves(table.getFilteredRowModel().rows as R<T>[]);
  const selected = filtered.filter((r) => (r as unknown as { getIsSelected(): boolean }).getIsSelected());
  const total = serverRowCount ?? all;
  const col = options.selectedTotalColumn ? table.getColumn(options.selectedTotalColumn) : undefined;
  const sum = col && selected.length > 0 ? selected.reduce((s, r) => s + (Number(r.getValue(col.id)) || 0), 0) : undefined;
  const header = col ? (typeof col.columnDef.header === "string" ? col.columnDef.header : col.id) : "";
  const format = col ? getMeta(col.columnDef).totalFormat : undefined;

  return (
    <div className="tenag__status" role="group" aria-label={locale.statusBar}>
      <span>{locale.statusRows}: <b>{fmt.format(filtered.length)}</b>{filtered.length !== total ? ` ${locale.statusOf} ${fmt.format(total)}` : ""}</span>
      {selected.length > 0 && <span>{locale.statusSelected}: <b>{fmt.format(selected.length)}</b></span>}
      {sum !== undefined && <span>{header}: <b>{format ? format(sum) : fmt.format(sum)}</b></span>}
    </div>
  );
}
