"use client";

import { useState } from "react";
import { Menu, type MenuItem } from "./Menu";
import type { RowData } from "@tanstack/react-table";
import type { GridColumnDef } from "./types";

export type { MenuItem };

export interface RowActionsOptions<T extends RowData> {
  /** The menu entries for one row. Return an empty array to hide the button for that row. */
  items: (row: T) => MenuItem[];
  /** Column header text. Default "" (unlabelled). */
  header?: string;
  /** Accessible name of the button, per row. Default "Row actions". */
  label?: (row: T) => string;
  /** Column width in px. Default 56. */
  size?: number;
  id?: string;
}

function RowActionsButton({ items, label }: { items: MenuItem[]; label: string }) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  if (items.length === 0) return null;
  return (
    <>
      <button
        type="button"
        className="tenag__actions-btn"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={at !== null}
        onClick={(e) => { e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); setAt(at ? null : { x: r.left, y: r.bottom + 2 }); }}
        onDoubleClick={(e) => e.stopPropagation()}
      >
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden focusable="false"><circle cx="3" cy="8" r="1.4" /><circle cx="8" cy="8" r="1.4" /><circle cx="13" cy="8" r="1.4" /></svg>
      </button>
      {at && <Menu x={at.x} y={at.y} items={items} label={label} onClose={() => setAt(null)} />}
    </>
  );
}

/**
 * A ready-made "…" actions column: a button on every row that opens a keyboard-accessible menu. It is not sortable,
 * filterable, movable or exported, and it stays centred in the row.
 *
 * ```tsx
 * columns={[...cols, rowActionsColumn<Test>({ items: (t) => [{ id: "edit", label: "Edit", onSelect: () => edit(t) }] })]}
 * ```
 */
export function rowActionsColumn<T extends RowData>(opts: RowActionsOptions<T>): GridColumnDef<T> {
  const label = opts.label ?? (() => "Row actions");
  return {
    id: opts.id ?? "__actions",
    header: opts.header ?? "",
    size: opts.size ?? 56,
    enableSorting: false,
    enableColumnFilter: false,
    enableResizing: false,
    enableHiding: false,
    meta: { movable: false },
    cell: ({ row }) => <RowActionsButton items={opts.items(row.original)} label={label(row.original)} />,
  } as GridColumnDef<T>;
}
