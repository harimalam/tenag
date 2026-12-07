import type { RowData } from "@tanstack/react-table";
import type { GridColumnDef } from "./types";
import { defId } from "./flex";
import { getMeta, matchNumber, type FilterType } from "./filters";

export type AdvOp =
  | "contains" | "notContains" | "equals" | "notEquals" | "startsWith" | "endsWith"
  | "eq" | "neq" | "gt" | "gte" | "lt" | "lte" | "between"
  | "before" | "after" | "on"
  | "isTrue" | "isFalse"
  | "blank" | "notBlank";

export interface AdvCondition { type: "cond"; column: string; op: AdvOp; value?: string; value2?: string }
export interface AdvGroup { type: "group"; join: "and" | "or"; items: (AdvCondition | AdvGroup)[] }

export const OPS: Record<FilterType, AdvOp[]> = {
  text: ["contains", "notContains", "equals", "notEquals", "startsWith", "endsWith", "blank", "notBlank"],
  set: ["equals", "notEquals", "contains", "blank", "notBlank"],
  number: ["eq", "neq", "gt", "gte", "lt", "lte", "between", "blank", "notBlank"],
  date: ["on", "before", "after", "blank", "notBlank"],
  boolean: ["isTrue", "isFalse"],
};

export const OP_LABEL: Record<AdvOp, string> = {
  contains: "contains", notContains: "does not contain", equals: "equals", notEquals: "does not equal", startsWith: "starts with", endsWith: "ends with",
  eq: "=", neq: "≠", gt: ">", gte: "≥", lt: "<", lte: "≤", between: "between",
  before: "before", after: "after", on: "on", isTrue: "is true", isFalse: "is false", blank: "is blank", notBlank: "is not blank",
};

export const needsValue = (op: AdvOp) => !["blank", "notBlank", "isTrue", "isFalse"].includes(op);

const day = (v: unknown) => {
  const d = v instanceof Date ? v : new Date(v as string | number);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
};

export function evalCondition(c: AdvCondition, value: unknown, type: FilterType): boolean {
  const blank = value == null || value === "";
  if (c.op === "blank") return blank;
  if (c.op === "notBlank") return !blank;
  if (c.op === "isTrue") return value === true;
  if (c.op === "isFalse") return value === false || blank;
  const q = c.value ?? "";
  if (q === "" && needsValue(c.op)) return true; // an unfinished condition does not filter yet
  if (type === "number") {
    const n = Number(value);
    if (blank || Number.isNaN(n)) return false;
    const a = Number(q), b = Number(c.value2);
    switch (c.op) {
      case "eq": return n === a;
      case "neq": return n !== a;
      case "gt": return n > a;
      case "gte": return n >= a;
      case "lt": return n < a;
      case "lte": return n <= a;
      case "between": return c.value2 === undefined || c.value2 === "" ? n >= a : n >= Math.min(a, b) && n <= Math.max(a, b);
      default: return matchNumber(value, q);
    }
  }
  if (type === "date") {
    const d = day(value);
    if (!d) return false;
    return c.op === "before" ? d < q : c.op === "after" ? d > q : d === q;
  }
  const s = String(value ?? "").toLowerCase();
  const t = q.toLowerCase();
  switch (c.op) {
    case "contains": return s.includes(t);
    case "notContains": return !s.includes(t);
    case "equals": return s === t;
    case "notEquals": return s !== t;
    case "startsWith": return s.startsWith(t);
    case "endsWith": return s.endsWith(t);
    default: return true;
  }
}

export function evalGroup(g: AdvGroup, valueOf: (column: string) => unknown, typeOf: (column: string) => FilterType): boolean {
  if (g.items.length === 0) return true;
  const test = (it: AdvCondition | AdvGroup) => (it.type === "group" ? evalGroup(it, valueOf, typeOf) : evalCondition(it, valueOf(it.column), typeOf(it.column)));
  return g.join === "and" ? g.items.every(test) : g.items.some(test);
}

/** Does the tree contain at least one usable condition? */
export const isActive = (g: AdvGroup | null | undefined): g is AdvGroup =>
  !!g && g.items.some((i) => (i.type === "group" ? isActive(i) : !needsValue(i.op) || (i.value ?? "") !== ""));

/** id -> value getter for every leaf column of the user's column definitions. */
export function valueGetters<T extends RowData>(cols: GridColumnDef<T>[], out = new Map<string, { get: (row: T, i: number) => unknown; type: FilterType }>()) {
  for (const c of cols) {
    const def = c as GridColumnDef<T> & { columns?: GridColumnDef<T>[]; accessorFn?: (row: T, i: number) => unknown; accessorKey?: string };
    if (def.columns) { valueGetters(def.columns, out); continue; }
    const id = defId(def as { id?: string; accessorKey?: unknown });
    if (!id) continue;
    const type = getMeta(def).filterType ?? "text";
    const key = def.accessorKey;
    out.set(id, {
      type,
      get: def.accessorFn ?? (key ? (row) => key.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown> | null)?.[k], row) : () => undefined),
    });
  }
  return out;
}
