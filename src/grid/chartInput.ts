import type { RowData } from "@tanstack/react-table";
import { columnLabel } from "./menuItems";
import type { Interaction } from "./interaction";
import type { GridRow, GridTable } from "./useGrid";

export interface ChartInput {
  headers: string[];
  rows: unknown[][];
}

const MAX_ROWS = 50;
const isInternal = (id: string) => id.startsWith("__");

const leafRows = <T extends RowData>(list: GridRow<T>[]): GridRow<T>[] =>
  list.flatMap((r) => (r.getIsGrouped() ? leafRows<T>(r.subRows as GridRow<T>[]) : [r]));

/** What to chart: the selected cell range if there is one, otherwise the first rows of the filtered data. */
export function chartInput<T extends RowData>(table: GridTable<T>, interaction: Interaction<T>): ChartInput {
  const block = interaction.getRangeCells();
  if (block) {
    return {
      headers: block[0]!.map((c) => {
        const column = table.getColumn(c.colId);
        return column ? columnLabel(column) : c.colId;
      }),
      rows: block.map((row) => row.map((c) => table.getRow(c.rowId).getValue(c.colId))),
    };
  }
  const columns = table.getVisibleLeafColumns().filter((c) => !isInternal(c.id));
  return {
    headers: columns.map(columnLabel),
    rows: leafRows<T>(table.getFilteredRowModel().rows as GridRow<T>[])
      .slice(0, MAX_ROWS)
      .map((r) => columns.map((c) => r.getValue(c.id))),
  };
}
