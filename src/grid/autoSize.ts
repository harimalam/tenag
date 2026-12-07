import type { RowData, Table } from "@tanstack/react-table";
import type { GridFeatures } from "./features";

const SAMPLE_ROWS = 500;

/** Measure content width per column with canvas text metrics (no layout thrash). */
export function measureColumns<T extends RowData>(
  table: Table<GridFeatures, T>,
  el: HTMLElement | null,
  ids?: string[],
): Record<string, number> {
  if (!el || typeof document === "undefined") return {};
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return {};
  const cs = getComputedStyle(el);
  const fontBody = `${cs.fontSize} ${cs.fontFamily}`;
  const fontHead = `600 ${fontBody}`;
  const padX = (parseFloat(cs.getPropertyValue("--tenag-cell-padding-x")) || 12) * 2;
  const extra = padX + 22; // sort arrow + resize handle
  const rows = table.getRowModel().rows.slice(0, SAMPLE_ROWS);
  const out: Record<string, number> = {};

  for (const column of table.getVisibleLeafColumns()) {
    if (ids && !ids.includes(column.id)) continue;
    const header = column.columnDef.header;
    ctx.font = fontHead;
    let max = ctx.measureText(typeof header === "string" ? header : column.id).width;
    if (column.accessorFn) {
      ctx.font = fontBody;
      for (const row of rows) {
        const v = row.getValue(column.id);
        if (v != null) max = Math.max(max, ctx.measureText(String(v)).width);
      }
    }
    const min = column.columnDef.minSize ?? 40;
    const maxSize = column.columnDef.maxSize ?? 600;
    out[column.id] = Math.round(Math.min(maxSize, Math.max(min, max + extra)));
  }
  return out;
}
