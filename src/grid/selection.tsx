"use client";

import { useEffect, useRef } from "react";
import type { Row, RowData, Table } from "@tanstack/react-table";
import { useGridLocale } from "./context";
import type { GridFeatures } from "./features";
import type { GridColumnDef } from "./types";

export const SELECT_COLUMN_ID = "__select";

function Checkbox({ indeterminate, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { indeterminate?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = !!indeterminate; }, [indeterminate]);
  return <input ref={ref} type="checkbox" className="tenag__check" {...props} />;
}

function SelectAllHeader<T extends RowData>({ table, multiple }: { table: Table<GridFeatures, T>; multiple: boolean }) {
  const locale = useGridLocale();
  if (!multiple) return <span className="tenag__sr">{locale.selectColumn}</span>;
  return (
    <Checkbox
      aria-label={locale.selectAll}
      checked={table.getIsAllRowsSelected()}
      indeterminate={table.getIsSomeRowsSelected()}
      onChange={table.getToggleAllRowsSelectedHandler()}
    />
  );
}

function SelectRowCell<T extends RowData>({ row }: { row: Row<GridFeatures, T> }) {
  const locale = useGridLocale();
  return <Checkbox aria-label={locale.selectRow} checked={row.getIsSelected()} disabled={!row.getCanSelect()} onChange={row.getToggleSelectedHandler()} />;
}

/** Checkbox column. Shift+click selects an inclusive range (built into TanStack v9). */
export function createSelectColumn<T extends RowData>(multiple: boolean): GridColumnDef<T> {
  return {
    id: SELECT_COLUMN_ID,
    size: 44,
    minSize: 44,
    enableSorting: false,
    enableResizing: false,
    enableHiding: false,
    header: ({ table }) => <SelectAllHeader table={table} multiple={multiple} />,
    cell: ({ row }) => <SelectRowCell row={row} />,
  };
}
