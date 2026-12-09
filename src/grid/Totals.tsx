"use client";

import type { ReactNode } from "react";
import type { Row, RowData } from "@tanstack/react-table";
import type { GridFeatures } from "./features";
import { aggregate, getMeta, type TotalSpec } from "./filters";
import { Regions, cx, windowed } from "./parts";
import type { ColWindow } from "./colWindow";
import type { GridLocale } from "./locale";
import type { GridTable } from "./useGrid";

export type TotalScope = "filtered" | "page" | "selected";

export interface TotalsOptions {
  /** Which total rows to show. Default: filtered (+ selected once something is ticked). */
  scopes?: TotalScope[];
  /** Column that holds the row label ("Total"). Default: first data column without a total. */
  labelColumn?: string;
  /** Server-side totals: values per column id, shown instead of computing over the loaded rows. */
  values?: Record<string, unknown>;
}


type R<T extends RowData> = Row<GridFeatures, T>;

const leaves = <T extends RowData>(list: R<T>[]): R<T>[] =>
  list.flatMap((r) => (r.getIsGrouped() ? leaves(r.subRows as R<T>[]) : [r]));

const fmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

function compute(spec: TotalSpec, values: unknown[], rows: unknown[]): unknown {
  return typeof spec === "function" ? spec(rows) : aggregate(spec, values);
}

export interface TotalsModel<T extends RowData> {
  options: TotalsOptions;
  scopes: TotalScope[];
  labelId: string | undefined;
  filtered: R<T>[];
  selected: R<T>[];
}

/** Which total rows the footer shows and over which rows; null when no column has a total and there are no server values. */
export function totalsModel<T extends RowData>(table: GridTable<T>, options: TotalsOptions): TotalsModel<T> | null {
  const cols = table.getVisibleLeafColumns().filter((c) => !c.id.startsWith("__"));
  const withTotal = cols.filter((c) => getMeta(c.columnDef).total !== undefined);
  if (withTotal.length === 0 && !options.values) return null;
  const labelId = options.labelColumn ?? cols.find((c) => getMeta(c.columnDef).total === undefined)?.id ?? cols[0]?.id;
  const filtered = leaves(table.getFilteredRowModel().rows as R<T>[]);
  const selected = filtered.filter((r) => (r as unknown as { getIsSelected(): boolean }).getIsSelected());
  const scopes = (options.scopes ?? (selected.length > 0 ? ["filtered", "selected"] : ["filtered"]))
    .filter((s) => s !== "selected" || selected.length > 0);
  return { options, scopes, labelId, filtered, selected };
}

/** Pinned total rows at the bottom of the grid (ERP-style footer). */
export function Totals<T extends RowData>({
  table, model, locale, rowHeight, win, rowIndexBase,
}: { table: GridTable<T>; model: TotalsModel<T>; locale: GridLocale; rowHeight: number; win?: ColWindow; rowIndexBase: number }) {
  const { options, scopes, labelId, filtered, selected } = model;
  const rowsFor = (s: TotalScope) => (s === "filtered" ? filtered : s === "page" ? leaves(table.getRowModel().rows as R<T>[]) : selected);
  const label = (s: TotalScope) => (s === "filtered" ? locale.total : s === "page" ? locale.pageTotal : locale.selectedTotal);

  const totalRows = scopes
    .map((s) => {
      const rows = rowsFor(s);
      const cell = (colId: string): ReactNode => {
        const col = table.getColumn(colId);
        if (!col) return null;
        const meta = getMeta(col.columnDef);
        if (colId === labelId) return label(s);
        const server = s === "filtered" && options.values ? options.values[colId] : undefined;
        if (meta.total === undefined && server === undefined) return null;
        const value = server !== undefined ? server : compute(meta.total!, rows.map((r) => r.getValue(colId)), rows.map((r) => r.original));
        if (value === undefined || value === null) return null;
        if (meta.totalFormat) return meta.totalFormat(value);
        return typeof value === "number" ? fmt.format(value) : String(value);
      };
      return { scope: s, cell };
    });

  return (
    <div className="tenag__totals" role="rowgroup">
      {totalRows.map(({ scope, cell }, i) => (
        <div key={scope} role="row" aria-rowindex={rowIndexBase + i + 1} className={cx("tenag__row", "tenag__row--static", "tenag__row--total", `tenag__row--total-${scope}`)} style={{ height: rowHeight }}>
          <Regions
            table={table}
            win={win}
            render={(region, w) =>
              windowed(
                region === "start" ? table.getStartVisibleLeafColumns() : region === "end" ? table.getEndVisibleLeafColumns() : table.getCenterVisibleLeafColumns(),
                (c) => c.getSize(),
                w,
                (c) => (
                  <div
                    key={c.id}
                    role="gridcell"
                    aria-readonly="true"
                    className={cx("tenag__cell", "tenag__cell--total", c.getIsPinned() && "tenag__cell--pinned")}
                    style={{ width: c.getSize() }}
                  >
                    {cell(c.id)}
                  </div>
                ),
              )
            }
          />
        </div>
      ))}
    </div>
  );
}
