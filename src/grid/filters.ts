import type { RowData } from "@tanstack/react-table";
import type { GridColumnDef } from "./types";

export type FilterType = "text" | "number" | "date" | "boolean" | "set";

/** Read grid-specific column meta (filterType, headerTooltip) without module augmentation. */
export type EditorType = "text" | "number" | "date" | "select" | "largeText" | "checkbox";
export type TotalSpec = "sum" | "avg" | "min" | "max" | "count" | ((rows: any[]) => unknown);

export interface ColumnMetaOptions {
  filterType?: FilterType;
  headerTooltip?: string;
  /** Share leftover width with other flex columns by weight (like CSS flex-grow). */
  flex?: number;
  minWidth?: number;
  maxWidth?: number;
  /** Footer total for this column (`totals` prop): a built-in aggregation or `(rows) => value`. */
  total?: TotalSpec;
  /** Format a total value for display. */
  totalFormat?: (value: any) => string;
  /** Value shown on group rows for this column. */
  aggregation?: "sum" | "avg" | "min" | "max" | "count";
  /** Allow inline editing. A function decides per row. */
  editable?: boolean | ((row: any) => boolean);
  editor?: EditorType;
  /** Choices for the `select` editor. */
  options?: (string | { label: string; value: string })[];
  /** Return an error message to reject a value. */
  validate?: (value: unknown, row: any) => string | null | undefined;
}
export function aggregate(kind: NonNullable<ColumnMetaOptions["aggregation"]>, values: unknown[]): number | undefined {
  const nums = values.map((v) => (typeof v === "number" ? v : Number(v))).filter((n) => !Number.isNaN(n));
  if (kind === "count") return values.length;
  if (!nums.length) return undefined;
  switch (kind) {
    case "sum": return nums.reduce((a, b) => a + b, 0);
    case "avg": return nums.reduce((a, b) => a + b, 0) / nums.length;
    case "min": return Math.min(...nums);
    case "max": return Math.max(...nums);
  }
}

export function getMeta(def: { meta?: unknown }): ColumnMetaOptions {
  return (def.meta as ColumnMetaOptions | undefined) ?? {};
}

const blank = (v: unknown) => v == null || v === "";

/**
 * Number filter input syntax: `42`, `>30`, `>=30`, `<5`, `<=5`, `!=7`, `10-20` (inclusive range).
 */
export function matchNumber(value: unknown, expr: string): boolean {
  const n = typeof value === "number" ? value : Number(value);
  if (Number.isNaN(n)) return false;
  const q = expr.trim();
  let m: RegExpMatchArray | null;
  if ((m = q.match(/^(>=|<=|!=|>|<|=)?\s*(-?\d+(?:\.\d+)?)$/))) {
    const t = Number(m[2]);
    switch (m[1]) {
      case ">": return n > t;
      case ">=": return n >= t;
      case "<": return n < t;
      case "<=": return n <= t;
      case "!=": return n !== t;
      default: return n === t;
    }
  }
  if ((m = q.match(/^(-?\d+(?:\.\d+)?)\s*-\s*(-?\d+(?:\.\d+)?)$/))) return n >= Number(m[1]) && n <= Number(m[2]);
  return true; // incomplete expression while typing: don't hide everything
}

const dayKey = (v: unknown) => {
  const d = v instanceof Date ? v : new Date(v as string | number);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
};

type AnyFilterFn = ((row: { getValue: (id: string) => unknown }, id: string, value: string) => boolean) & {
  autoRemove?: (v: unknown) => boolean;
};

const numberFilter: AnyFilterFn = (row, id, value) => matchNumber(row.getValue(id), String(value));
numberFilter.autoRemove = blank;
const dateFilter: AnyFilterFn = (row, id, value) => dayKey(row.getValue(id)) === String(value);
dateFilter.autoRemove = blank;
const boolFilter: AnyFilterFn = (row, id, value) => String(Boolean(row.getValue(id))) === String(value);
boolFilter.autoRemove = blank;

const setFilterFn: AnyFilterFn = (row, id, value) => (Array.isArray(value) ? (value as string[]).includes(String(row.getValue(id) ?? "")) : true);
setFilterFn.autoRemove = (v) => v == null;

const fnFor: Record<FilterType, unknown> = {
  set: setFilterFn,
  text: "includesString",
  number: numberFilter,
  date: dateFilter,
  boolean: boolFilter,
};

/** Assign a filterFn from `meta.filterType` to columns that do not define one (recursive for groups). */
export function withFilterFns<T extends RowData>(cols: GridColumnDef<T>[]): GridColumnDef<T>[] {
  return cols.map((c) => {
    const col = c as GridColumnDef<T> & { columns?: GridColumnDef<T>[]; filterFn?: unknown };
    if (col.columns) return { ...col, columns: withFilterFns(col.columns) } as GridColumnDef<T>;
    if (col.filterFn) return col;
    return { ...col, filterFn: fnFor[getMeta(col).filterType ?? "text"] } as GridColumnDef<T>;
  });
}
