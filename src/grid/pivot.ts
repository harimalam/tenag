import type { RowData } from "@tanstack/react-table";
import type { GridColumnDef } from "./types";
import { valueGetters } from "./advanced";
import { collectLeaves } from "./flex";
import { aggregate } from "./filters";

export type PivotAgg = "sum" | "avg" | "min" | "max" | "count";

export interface PivotConfig {
  /** Column ids that become the row labels (one output row per distinct combination). */
  rows: string[];
  /** Column id whose distinct values become column groups. Omit for a plain "group by" table. */
  columns?: string;
  /** What to compute in every cell. */
  values: { column: string; agg?: PivotAgg; label?: string }[];
  /** Add a grand-total column group (default true when `columns` is set). */
  totals?: boolean;
}

type Out = Record<string, unknown> & { __pivotKey: string };
const SEP = "\u0001";
const round = (n: number | undefined) => (n === undefined ? null : Math.round(n * 100) / 100);

/** Client-side pivot: returns the pivoted rows and the column definitions that show them. */
export function buildPivot<T extends RowData>(
  data: T[],
  columns: GridColumnDef<T>[],
  cfg: PivotConfig,
): { data: Out[]; columns: GridColumnDef<Out>[] } {
  const getters = valueGetters(columns);
  const get = (row: T, id: string, i: number) => getters.get(id)?.get(row, i);
  const headerOf = (id: string) => {
    const find = (cols: GridColumnDef<T>[]): string | undefined => {
      for (const c of cols) {
        const def = c as GridColumnDef<T> & { columns?: GridColumnDef<T>[]; header?: unknown; id?: string; accessorKey?: string };
        if (def.columns) { const h = find(def.columns); if (h) return h; continue; }
        if ((def.id ?? def.accessorKey) === id && typeof def.header === "string") return def.header;
      }
      return undefined;
    };
    return find(columns) ?? id;
  };
  const sizeOf = new Map(collectLeaves(columns).map((l) => [l.id, l.size]));

  const pivotValues = new Set<string>();
  type Bucket = Record<string, unknown[]>; // `${pivotValue}${SEP}${valueIndex}` -> raw values
  const groups = new Map<string, { labels: unknown[]; buckets: Bucket }>();

  data.forEach((row, i) => {
    const labels = cfg.rows.map((r) => get(row, r, i));
    const key = labels.map(String).join(SEP);
    let g = groups.get(key);
    if (!g) { g = { labels, buckets: {} }; groups.set(key, g); }
    const pv = cfg.columns ? String(get(row, cfg.columns, i) ?? "") : "";
    if (cfg.columns) pivotValues.add(pv);
    cfg.values.forEach((v, k) => {
      const raw = get(row, v.column, i);
      (g!.buckets[`${pv}${SEP}${k}`] ??= []).push(raw);
      (g!.buckets[`*${SEP}${k}`] ??= []).push(raw);
    });
  });

  const pvList = [...pivotValues].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const cellKey = (pv: string, k: number) => `p${SEP}${pv}${SEP}${k}`;
  const out: Out[] = [...groups.entries()].map(([key, g]) => {
    const row: Out = { __pivotKey: key };
    cfg.rows.forEach((r, i) => { row[r] = g.labels[i]; });
    for (const pv of [...pvList, "*"]) cfg.values.forEach((v, k) => {
      const vals = g.buckets[`${pv}${SEP}${k}`];
      row[cellKey(pv, k)] = vals ? round(aggregate(v.agg ?? "sum", vals)) : null;
    });
    return row;
  });

  const valueCols = (pv: string): GridColumnDef<Out>[] =>
    cfg.values.map((v, k) => ({
      id: cellKey(pv, k),
      header: v.label ?? `${v.agg ?? "sum"} of ${headerOf(v.column)}`,
      size: 130,
      accessorFn: (r: Out) => r[cellKey(pv, k)],
      meta: { filterType: "number", total: v.agg === "avg" ? "avg" : v.agg === "count" ? "sum" : v.agg ?? "sum" },
    } as GridColumnDef<Out>));

  const outCols: GridColumnDef<Out>[] = [
    ...cfg.rows.map((r) => ({ id: r, header: headerOf(r), size: sizeOf.get(r) ?? 160, accessorFn: (row: Out) => row[r] } as GridColumnDef<Out>)),
    ...(cfg.columns
      ? pvList.map((pv) => ({ id: `pg${SEP}${pv}`, header: pv === "" ? "(blank)" : pv, columns: valueCols(pv) } as GridColumnDef<Out>))
      : valueCols("*")),
    ...(cfg.columns && cfg.totals !== false ? [{ id: "pg*", header: "Total", columns: valueCols("*") } as GridColumnDef<Out>] : []),
  ];
  return { data: out, columns: outCols };
}
