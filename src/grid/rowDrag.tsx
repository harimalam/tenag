"use client";

import { createContext, useContext, type HTMLAttributes } from "react";
import type { RowData } from "@tanstack/react-table";
import type { GridColumnDef } from "./types";
import { useGridLocale } from "./context";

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
    header: function DragHeader() {
      return <span className="tenag__sr">{useGridLocale().dragHandleColumn}</span>;
    },
    cell: function DragCell() {
      const handle = useContext(RowDragContext);
      const locale = useGridLocale();
      return (
        <span {...handle} className={`tenag__grip tenag__grip--row ${handle?.className ?? ""}`} aria-label={locale.dragRow}>
          ⠿
        </span>
      );
    },
  };
}
