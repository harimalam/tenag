import type { Row, RowData } from "@tanstack/react-table";
import { formatDateText } from "./dates";
import type { GridFeatures } from "./features";

export interface CsvOptions {
  fileName?: string;
  /** Column ids to include. Default: all visible, non-internal columns. */
  columns?: string[];
  /** Export only selected rows. */
  onlySelected?: boolean;
  includeHeaders?: boolean;
  separator?: string;
  /** Prefix `'` to text starting with = + - @ so spreadsheets do not run it as a formula. Default true. */
  sanitizeFormulas?: boolean;
  /** Skip rows for which this returns true (used to drop full-width rows). */
  skipRow?: (row: unknown) => boolean;
}

interface CsvTable<T extends RowData> {
  getVisibleLeafColumns(): { id: string; columnDef: { header?: unknown } }[];
  getSortedRowModel(): { rows: Row<GridFeatures, T>[] };
}

export function csvEscape(value: unknown, sep: string, sanitize: boolean): string {
  let s = value == null ? "" : value instanceof Date ? formatDateText(value) : typeof value === "object" ? JSON.stringify(value) : String(value);
  if (sanitize && typeof value === "string" && /^[=+\-@\t\r]/.test(s) && Number.isNaN(Number(s))) s = `'${s}`;
  return s.includes(sep) || /["\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Headers + raw values of the exported rows (filtered + sorted, all pages; groups flattened to leaves, tree rows kept). */
export function exportMatrix<T extends RowData>(table: CsvTable<T>, opts: CsvOptions = {}): { headers: string[]; rows: unknown[][] } {
  const { columns, onlySelected, skipRow } = opts;
  const cols = table.getVisibleLeafColumns().filter((c) => !c.id.startsWith("__") && (!columns || columns.includes(c.id)));
  type AnyR = Row<GridFeatures, T> & { getIsGrouped?(): boolean };
  const flatten = (list: AnyR[]): AnyR[] =>
    list.flatMap((r) => (r.getIsGrouped?.() ? flatten(r.subRows as AnyR[]) : r.subRows.length ? [r, ...flatten(r.subRows as AnyR[])] : [r]));
  let rows = flatten(table.getSortedRowModel().rows as AnyR[]);
  if (onlySelected) rows = rows.filter((r) => (r as unknown as { getIsSelected(): boolean }).getIsSelected());
  if (skipRow) rows = rows.filter((r) => !skipRow(r.original));
  return {
    headers: cols.map((c) => (typeof c.columnDef.header === "string" ? c.columnDef.header : c.id)),
    rows: rows.map((r) => cols.map((c) => (r as unknown as { getValue(id: string): unknown }).getValue(c.id))),
  };
}

/** Filtered + sorted rows across all pages (loaded rows in server mode). */
export function buildCsv<T extends RowData>(table: CsvTable<T>, opts: CsvOptions = {}): string {
  const { includeHeaders = true, separator = ",", sanitizeFormulas = true } = opts;
  const { headers, rows } = exportMatrix(table, opts);
  const lines: string[] = [];
  if (includeHeaders) lines.push(headers.map((h) => csvEscape(h, separator, false)).join(separator));
  for (const row of rows) lines.push(row.map((v) => csvEscape(v, separator, sanitizeFormulas)).join(separator));
  return lines.join("\r\n");
}

export function downloadCsv(csv: string, fileName = "export.csv") {
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }); // BOM so Excel reads UTF-8
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName.endsWith(".csv") ? fileName : `${fileName}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
