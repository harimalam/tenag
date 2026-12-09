"use client";

import { useEffect, useRef, useState } from "react";
import type { Column, RowData } from "@tanstack/react-table";
import type { GridFeatures } from "./features";
import { getMeta } from "./filters";
import { SetFilter } from "./SetFilter";
import { Regions, cellStyle, windowed } from "./parts";
import type { ColWindow } from "./colWindow";
import type { ResolvedGridLocale } from "./locale";
import type { GridTable } from "./useGrid";

function FilterInput<T extends RowData>({ column, locale, debounce }: { column: Column<GridFeatures, T, unknown>; locale: ResolvedGridLocale; debounce: number }) {
  const type = getMeta(column.columnDef).filterType ?? "text";
  const external = (column.getFilterValue() as string | undefined) ?? "";
  const [value, setValue] = useState(external);
  // last value this input pushed into the grid; lets us tell our own echo from an outside change
  const sent = useRef(external);

  // follow OUTSIDE changes only (clear all, state restore). Ignoring our own echo avoids a stale
  // echo overwriting what the user is typing.
  useEffect(() => {
    if (external !== sent.current) { sent.current = external; setValue(external); }
  }, [external]);
  useEffect(() => {
    if (value === sent.current) return;
    const t = setTimeout(() => { sent.current = value; column.setFilterValue(value === "" ? undefined : value); }, debounce);
    return () => clearTimeout(t);
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  const label = `${locale.filterBy} ${typeof column.columnDef.header === "string" ? column.columnDef.header : column.id}`;
  if (type === "boolean") {
    return (
      <select className="tenag__finput" aria-label={label} value={value} onChange={(e) => { setValue(e.target.value); sent.current = e.target.value; column.setFilterValue(e.target.value || undefined); }}>
        <option value="">{locale.all}</option>
        <option value="true">{locale.yes}</option>
        <option value="false">{locale.no}</option>
      </select>
    );
  }
  return (
    <input
      className="tenag__finput"
      aria-label={label}
      type={type === "date" ? "date" : "text"}
      placeholder={type === "number" ? locale.numberPlaceholder : locale.filterPlaceholder}
      value={value}
      onChange={(e) => setValue(e.target.value)}
    />
  );
}

export function FilterRow<T extends RowData>({
  table, locale, debounce = 250, win, rowIndex,
}: { table: GridTable<T>; locale: ResolvedGridLocale; debounce?: number; win?: ColWindow; rowIndex: number }) {
  return (
    <div className="tenag__hrow tenag__frow" role="row" aria-rowindex={rowIndex}>
      <Regions
        table={table}
        win={win}
        render={(region, w) =>
          windowed(
            region === "start" ? table.getStartVisibleLeafColumns() : region === "end" ? table.getEndVisibleLeafColumns() : table.getCenterVisibleLeafColumns(),
            (column) => column.getSize(),
            w,
            (column) => (
              <div
                key={column.id}
                role="gridcell"
                className={["tenag__fcell", column.getIsPinned() && "tenag__hcell--pinned"].filter(Boolean).join(" ")}
                style={cellStyle(column)}
              >
                {column.getCanFilter() ? (getMeta(column.columnDef).filterType === "set" ? <SetFilter column={column} table={table} locale={locale} /> : <FilterInput column={column} locale={locale} debounce={debounce} />) : null}
              </div>
            ),
          )
        }
      />
    </div>
  );
}
