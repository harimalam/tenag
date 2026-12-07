"use client";

import { createContext, useContext, type HTMLAttributes } from "react";
import type { RowData } from "@tanstack/react-table";
import type { GridColumnDef } from "./types";

export const DRAG_COLUMN_ID = "__drag";

/** Provided per row by the sortable row wrapper so the handle cell can bind dnd-kit listeners. */
export const RowDragContext = createContext<HTMLAttributes<HTMLElement> | null>(null);

export function createDragColumn<T extends RowData>(): GridColumnDef<T> {
  return {
    id: DRAG_COLUMN_ID,
    size: 32,
    minSize: 32,
    enableSorting: false,
    enableResizing: false,
    enableHiding: false,
    header: () => <span className="tenag__sr">Row drag handle</span>,
    cell: function DragCell() {
      const handle = useContext(RowDragContext);
      return (
        <span {...handle} className={`tenag__grip tenag__grip--row ${handle?.className ?? ""}`} aria-label="Drag to reorder row">
          ⠿
        </span>
      );
    },
  };
}
