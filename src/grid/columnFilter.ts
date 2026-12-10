import type { RowData } from "@tanstack/react-table";
import type { GridColumnDef } from "./types";
import { dayKey } from "./dates";
import { OPS, evalCondition, needsValue, type AdvCondition, type AdvOp } from "./advanced";
import { getMeta, matchNumber, type FilterType } from "./filters";

/**
 * What a column filter holds. A plain string is the default operator for the column type (contains / equals / on),
 * so state saved by earlier versions and simple server mappings keep working. Any other operator is an object.
 */
export interface FilterCondition { op: AdvOp; value: string; value2?: string }
export type ColumnFilterValue = string | (FilterCondition & { join?: "and" | "or"; second?: FilterCondition });

/** The operator a plain-string filter value stands for. */
export const defaultOp = (type: FilterType): AdvOp => (type === "number" ? "eq" : type === "date" ? "on" : "contains");

/** Operators offered by the filter-row menu. */
export const filterOps = (type: FilterType): AdvOp[] => OPS[type];

/** True when the filter has nothing to match yet (an operator that needs a value, but none typed). */
export const isEmptyFilter = (v: unknown) =>
  v == null || v === "" || (typeof v === "object" && !Array.isArray(v) && needsValue((v as { op: AdvOp }).op) && !(v as { value?: string }).value);

type AnyFilterFn = ((row: { getValue: (id: string) => unknown }, id: string, value: unknown) => boolean) & { autoRemove?: (v: unknown) => boolean };

type Cond = Exclude<ColumnFilterValue, string>;
const isCondition = (v: unknown): v is Cond => typeof v === "object" && v !== null && !Array.isArray(v) && "op" in v;
const asCondition = (column: string, v: FilterCondition): AdvCondition => ({ type: "cond", column, op: v.op, value: v.value, value2: v.value2 });
/** One or two conditions on a column. A second condition that has no value yet is ignored, so "OR <empty>" never matches everything. */
function evalColumn(id: string, v: Cond, cell: unknown, type: FilterType): boolean {
  const first = evalCondition(asCondition(id, v), cell, type);
  const second = v.second;
  if (!second || isEmptyFilter(second)) return first;
  const other = evalCondition(asCondition(id, second), cell, type);
  return v.join === "or" ? first || other : first && other;
}

const textFilter: AnyFilterFn = (row, id, value) => {
  const cell = row.getValue(id);
  if (isCondition(value)) return evalColumn(id, value, cell, "text");
  return String(cell ?? "").toLowerCase().includes(String(value).toLowerCase());
};
const numberFilter: AnyFilterFn = (row, id, value) =>
  isCondition(value) ? evalColumn(id, value, row.getValue(id), "number") : matchNumber(row.getValue(id), String(value));
const dateFilter: AnyFilterFn = (row, id, value) =>
  isCondition(value) ? evalColumn(id, value, row.getValue(id), "date") : dayKey(row.getValue(id)) === String(value);
const boolFilter: AnyFilterFn = (row, id, value) => String(Boolean(row.getValue(id))) === String(value);
const setFilterFn: AnyFilterFn = (row, id, value) => (Array.isArray(value) ? (value as string[]).includes(String(row.getValue(id) ?? "")) : true);

for (const fn of [textFilter, numberFilter, dateFilter, boolFilter]) fn.autoRemove = isEmptyFilter;
setFilterFn.autoRemove = (v) => v == null;

const fnFor: Record<FilterType, unknown> = { set: setFilterFn, text: textFilter, number: numberFilter, date: dateFilter, boolean: boolFilter };

/** Assign a filterFn from `meta.filterType` to columns that do not define one (recursive for groups). */
export function withFilterFns<T extends RowData>(cols: GridColumnDef<T>[]): GridColumnDef<T>[] {
  return cols.map((c) => {
    const col = c as GridColumnDef<T> & { columns?: GridColumnDef<T>[]; filterFn?: unknown };
    if (col.columns) return { ...col, columns: withFilterFns(col.columns) } as GridColumnDef<T>;
    if (col.filterFn) return col;
    return { ...col, filterFn: fnFor[getMeta(col).filterType ?? "text"] } as GridColumnDef<T>;
  });
}
