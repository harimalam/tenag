"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Cell, RowData } from "@tanstack/react-table";
import { useGridCtx, useGridLocale } from "./context";
import { CellEditor } from "./Editor";
import { aggregate, getMeta } from "./filters";
import type { GridFeatures } from "./features";
import type { GridTable } from "./useGrid";

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

/** One body cell: renders content, focus ring, inline editor, flash and tooltip. */
export function GridCell<T extends RowData>({
  cell, table, className, style, spanProps, skeleton,
}: {
  cell: Cell<GridFeatures, T, unknown>;
  table: GridTable<T>;
  className: string;
  style: CSSProperties;
  spanProps?: { "aria-rowspan"?: number; "aria-colspan"?: number };
  /** Server-side row model: this row is still loading. */
  skeleton?: boolean;
}) {
  const g = useGridCtx();
  const locale = useGridLocale();
  const ref = { rowId: cell.row.id, colId: cell.column.id };
  const value = cell.getValue();
  const meta = getMeta(cell.column.columnDef);

  const focused = !!g?.focus && g.focus.rowId === ref.rowId && g.focus.colId === ref.colId;
  const isEditing = !!g?.editing && g.editing.ref.rowId === ref.rowId && g.editing.ref.colId === ref.colId;

  // flash when the underlying value changes after mount
  const prev = useRef(value);
  const [flashing, setFlashing] = useState<"up" | "down" | "same" | false>(false);
  useEffect(() => {
    if (!g?.flash || Object.is(prev.current, value)) { prev.current = value; return; }
    const old = prev.current;
    prev.current = value;
    setFlashing(typeof value === "number" && typeof old === "number" ? (value > old ? "up" : "down") : "same");
    const t = setTimeout(() => setFlashing(false), 800);
    return () => clearTimeout(t);
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  const rinfo = g?.rangeEnabled ? g.rangeInfo(ref) : undefined;
  const synthetic = ref.colId.startsWith("__");
  const editable = !!g && !synthetic && !skeleton && g.canEdit(ref);
  const label = typeof cell.column.columnDef.header === "string" ? cell.column.columnDef.header : ref.colId;

  const groupRow = cell.row.getIsGrouped();
  let content: React.ReactNode;
  if (skeleton) {
    content = <span className="tenag__skeleton" aria-hidden />;
  } else if (groupRow) {
    if (cell.getIsGrouped()) {
      const row = cell.row;
      const count = row.getLeafRows().length;
      content = (
        <span className="tenag__group" style={{ paddingInlineStart: row.depth * 16 }}>
          <button
            type="button"
            className="tenag__chevron"
            tabIndex={-1}
            aria-label={row.getIsExpanded() ? locale.collapseGroup : locale.expandGroup}
            aria-expanded={row.getIsExpanded()}
            onClick={(e) => { e.stopPropagation(); row.toggleExpanded(); }}
          >
            {row.getIsExpanded() ? "▾" : "▸"}
          </button>
          <span className="tenag__group-label"><table.FlexRender cell={cell} /></span>
          <span className="tenag__group-count">({count})</span>
        </span>
      );
    } else if (cell.getIsPlaceholder() || !meta.aggregation) {
      content = null;
    } else {
      const v = aggregate(meta.aggregation, cell.row.getLeafRows().map((r) => r.getValue(cell.column.id)));
      content = v === undefined ? null : <span className="tenag__agg">{locale.formatNumber(v)}</span>;
    }
  } else if (isEditing && g) {
    content = (
      <CellEditor
        value={value}
        initial={g.editing!.initial}
        meta={meta}
        row={cell.row.original}
        label={label}
        onCommit={(v, m) => g.commitAndMove(ref, v, m.dr, m.dc)}
        onCancel={() => g.stopEdit(true)}
      />
    );
  } else if (editable && meta.editor === "checkbox") {
    content = (
      <input
        type="checkbox"
        className="tenag__check"
        aria-label={label}
        checked={!!value}
        onChange={(e) => g!.commit(ref, e.target.checked)}
        onClick={(e) => e.stopPropagation()}
      />
    );
  } else {
    // a block wrapper: a flex cell cannot draw "…" on text that is a direct child, a block can
    const inner = <table.FlexRender cell={cell} />;
    // built-in columns (selection, row actions) hold controls, not text: no clipping box around them
    content = cell.column.id.startsWith("__") ? inner : <span className="tenag__ctext">{inner}</span>;
  }

  // tree / master-detail: indent and expand chevron in the first data column
  const row = cell.row;
  if (!groupRow && (row.getCanExpand() || row.depth > 0) && !isEditing) {
    const firstData = table.getVisibleLeafColumns().find((c) => !c.id.startsWith("__"))?.id === cell.column.id;
    if (firstData) {
      const indent = table.state.grouping.length === 0 ? row.depth * 16 : 0;
      content = (
        <span className="tenag__group" style={{ paddingInlineStart: indent }}>
          {row.getCanExpand() ? (
            <button type="button" className="tenag__chevron" tabIndex={-1} aria-label={row.getIsExpanded() ? locale.collapseRow : locale.expandRow} aria-expanded={row.getIsExpanded()} onClick={(e) => { e.stopPropagation(); row.toggleExpanded(); }}>
              {row.getIsExpanded() ? "▾" : "▸"}
            </button>
          ) : <span className="tenag__chevron" aria-hidden />}
          {content}
        </span>
      );
    }
  }

  const tip = g?.tooltips && !isEditing && (typeof value === "string" || typeof value === "number") ? String(value) : undefined;

  return (
    <div
      id={g ? g.cellDomId(ref) : undefined}
      role="gridcell"
      data-rid={ref.rowId}
      data-cid={ref.colId}
      aria-selected={focused || (rinfo?.inRange && rinfo.multi) || undefined}
      aria-readonly={g && !synthetic && !editable ? true : undefined}
      title={tip}
      className={cx(className, rinfo?.inRange && rinfo.multi && "tenag__cell--range", rinfo?.inRange && rinfo.top && "tenag__cell--range-top", rinfo?.inRange && rinfo.bottom && "tenag__cell--range-bottom", rinfo?.inRange && rinfo.left && "tenag__cell--range-left", rinfo?.inRange && rinfo.right && "tenag__cell--range-right", rinfo?.preview && "tenag__cell--fill-preview", focused && "tenag__cell--focused", editable && "tenag__cell--editable", flashing && `tenag__cell--flash tenag__cell--flash-${flashing}`, isEditing && "tenag__cell--editing")}
      style={style}
      {...spanProps}
      onMouseDown={g && !synthetic ? (e) => g.pointerDown(ref, e) : undefined}
      onDoubleClick={editable && meta.editor !== "checkbox" ? () => g!.startEdit(ref) : undefined}
    >
      {content}
      {rinfo?.handle && editable && <span className="tenag__fill" aria-hidden onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); g!.startFill(); }} />}
    </div>
  );
}
