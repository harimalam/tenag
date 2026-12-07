"use client";

import { useEffect, useRef } from "react";
import type { RowData } from "@tanstack/react-table";
import type { GridColumnDef } from "./types";

export const SELECT_COLUMN_ID = "__select";

function Checkbox({ indeterminate, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { indeterminate?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = !!indeterminate; }, [indeterminate]);
  return <input ref={ref} type="checkbox" className="tenag__check" {...props} />;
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
    header: ({ table }) =>
      multiple ? (
        <Checkbox
          aria-label="Select all rows"
          checked={table.getIsAllRowsSelected()}
          indeterminate={table.getIsSomeRowsSelected()}
          onChange={table.getToggleAllRowsSelectedHandler()}
        />
      ) : (
        <span className="tenag__sr">Select</span>
      ),
    cell: ({ row }) => (
      <Checkbox
        aria-label="Select row"
        checked={row.getIsSelected()}
        disabled={!row.getCanSelect()}
        onChange={row.getToggleSelectedHandler()}
      />
    ),
  };
}
