"use client";

import type { CSSProperties, HTMLAttributes, Ref } from "react";
import type { Column, Header, Row, RowData } from "@tanstack/react-table";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { getMeta } from "./filters";
import type { GridFeatures } from "./features";
import { RowDragContext } from "./rowDrag";
import { GridCell } from "./GridCell";
import { useGridCtx, useGridLocale } from "./context";
import { windowByPixels, type ColWindow } from "./colWindow";
import type { GridTable } from "./useGrid";

export const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");


/** Pinning is handled by the sticky start/end regions, so a cell only needs its width. */
export function cellStyle<T extends RowData>(column: Column<GridFeatures, T, unknown>): CSSProperties {
  return { width: column.getSize() };
}

/** Render `items`, or only those inside the pixel window plus spacers that keep the region's full width. */
export function windowed<I>(items: I[], widthOf: (i: I) => number, win: ColWindow | undefined, renderItem: (i: I) => React.ReactNode): React.ReactNode {
  if (!win) return items.map(renderItem);
  const w = windowByPixels(items, widthOf, win.start, win.end);
  return (
    <>
      {w.leftPad > 0 && <div className="tenag__pad" style={{ width: w.leftPad }} />}
      {w.items.map(renderItem)}
      {w.rightPad > 0 && <div className="tenag__pad" style={{ width: w.rightPad }} />}
    </>
  );
}

export type RegionName = "start" | "center" | "end";

/**
 * Splits a row into pinned-start / center / pinned-end regions. The pinned regions are sticky as a
 * unit (so group headers, spans and filters stay aligned); the center region absorbs spare width so
 * the end region hugs the far edge.
 */
export function Regions<T extends RowData>({
  table, render, win,
}: { table: GridTable<T>; render: (region: RegionName, win?: ColWindow) => React.ReactNode; win?: ColWindow }) {
  const counts = {
    start: table.getStartVisibleLeafColumns().length,
    center: table.getCenterVisibleLeafColumns().length,
    end: table.getEndVisibleLeafColumns().length,
  };
  const sizes = { start: table.getStartTotalSize(), center: table.getCenterTotalSize(), end: table.getEndTotalSize() };
  return (
    <>
      {(["start", "center", "end"] as const)
        .filter((r) => counts[r] > 0)
        .map((r) => (
          <div
            key={r}
            className={cx("tenag__region", `tenag__region--${r}`, r !== "center" && "tenag__region--pinned")}
            style={r === "center" ? { flex: "1 0 auto", minWidth: sizes.center } : { width: sizes[r] }}
          >
            {render(r, r === "center" ? win : undefined)}
          </div>
        ))}
    </>
  );
}

interface DragBinding {
  setNodeRef: Ref<HTMLDivElement>;
  style?: CSSProperties;
  /** Keyboard handle: focusable, Space/Enter picks the column up, arrows move it. */
  handleProps: HTMLAttributes<HTMLSpanElement>;
  /** Pointer drag from anywhere on the header, like AG Grid. */
  pointerProps?: HTMLAttributes<HTMLDivElement>;
  dragging: boolean;
}

export function HeaderCell<T extends RowData>({
  table, header, className, drag, colEnter, settle, onMenu, onAutoSize,
}: { table: GridTable<T>; header: Header<GridFeatures, T, unknown>; className?: string; drag?: DragBinding; colEnter?: boolean; settle?: { x: number; go: boolean } | null; onAutoSize?: (columnId: string) => void; onMenu?: (column: Column<GridFeatures, T, unknown>, anchor: HTMLElement) => void }) {
  const column = header.column;
  const sorted = column.getIsSorted();
  const canSort = column.getCanSort();
  const pinned = column.getIsPinned();
  const isLeaf = header.subHeaders.length === 0;
  const sortCount = table.state.sorting.length;
  const tooltip = (column.columnDef.meta as { headerTooltip?: string } | undefined)?.headerTooltip;
  const locale = useGridLocale();

  // Only the dragged column changes size: every other column is pinned to its current width first, so flex columns
  // do not re-spread the difference (the grid scrolls sideways or leaves room at the end, like a spreadsheet).
  const startResize = (e: React.MouseEvent | React.TouchEvent) => {
    const current = Object.fromEntries(table.getVisibleLeafColumns().map((c) => [c.id, c.getSize()]));
    table.setColumnSizing((sizes) => ({ ...current, ...sizes }));
    header.getResizeHandler()(e);
  };

  return (
    <div
      ref={drag?.setNodeRef}
      role={header.isPlaceholder ? "presentation" : "columnheader"}
      title={tooltip}
      aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined}
      className={cx(
        "tenag__hcell",
        !isLeaf && "tenag__hcell--group",
        isLeaf && canSort && "tenag__hcell--sortable",
        pinned && "tenag__hcell--pinned",
        drag?.dragging && "tenag__hcell--dragging",
        drag?.pointerProps && "tenag__hcell--reorder",
        colEnter && "tenag__col-enter",
        settle?.go && "tenag__hcell--settle",
        className,
      )}
      style={{ width: header.getSize(), ...drag?.style, ...(settle ? { transform: `translateX(${settle.x}px)` } : null) }}
      {...drag?.pointerProps}
      onClick={isLeaf && canSort ? column.getToggleSortingHandler() : undefined}
    >
      {drag?.pointerProps && !pinned && (
        // no visible grip: the whole header drags. This handle exists for keyboard users and shows only while focused.
        <span className="tenag__grip" aria-label={locale.dragColumn} {...drag.handleProps} onClick={(e) => e.stopPropagation()} />
      )}
      {header.isPlaceholder ? null : <table.FlexRender header={header} />}
      {sorted && (
        <span className="tenag__sort" data-dir={sorted}>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden focusable="false">
            <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {sortCount > 1 && <sup>{column.getSortIndex() + 1}</sup>}
        </span>
      )}
      {isLeaf && onMenu && !header.isPlaceholder && !column.id.startsWith("__") && (
        <button
          type="button"
          className="tenag__hmenu"
          aria-label={`${locale.columnMenu}: ${typeof column.columnDef.header === "string" ? column.columnDef.header : column.id}`}
          aria-haspopup="menu"
          onClick={(e) => { e.stopPropagation(); onMenu(column, e.currentTarget); }}
          onMouseDown={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          ⋮
        </button>
      )}
      {isLeaf && column.getCanResize() && (
        <div
          className={cx("tenag__resizer", column.getIsResizing() && "tenag__resizer--active")}
          onMouseDown={startResize}
          onTouchStart={startResize}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={onAutoSize ? (e) => { e.stopPropagation(); onAutoSize(column.id); } : undefined}
        />
      )}
    </div>
  );
}

/** Header cell wired to dnd-kit's sortable context. */
export function SortableHeaderCell<T extends RowData>(props: {
  table: GridTable<T>; header: Header<GridFeatures, T, unknown>; className?: string; colEnter?: boolean; settle?: { x: number; go: boolean } | null;
  onMenu?: (column: Column<GridFeatures, T, unknown>, anchor: HTMLElement) => void;
  onAutoSize?: (columnId: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: props.header.column.id,
    disabled: !!props.header.column.getIsPinned() || getMeta(props.header.column.columnDef).movable === false,
  });
  return (
    <HeaderCell
      {...props}
      drag={{
        setNodeRef,
        dragging: isDragging,
        style: { transform: transform ? CSS.Translate.toString({ ...transform, y: 0 }) : undefined, /* horizontal only */ transition, zIndex: isDragging ? 4 : undefined },
        // the header keeps role=columnheader and is not a tab stop: only the hidden handle takes keyboard focus
        handleProps: { ...attributes, ...(listeners && { onKeyDown: listeners.onKeyDown }) } as HTMLAttributes<HTMLSpanElement>,
        pointerProps: listeners ? ({ onPointerDown: listeners.onPointerDown } as HTMLAttributes<HTMLDivElement>) : undefined,
      }}
    />
  );
}

export interface BodyRowProps<T extends RowData> {
  table: GridTable<T>;
  row: Row<GridFeatures, T>;
  index: number;
  /** Rows of the whole grid before this one's group (headers, pinned rows, earlier pages), for `aria-rowindex`. */
  rowIndexBase?: number;
  /** Virtual rows are absolutely positioned; static rows (pinned) flow normally. */
  start?: number;
  size: number;
  autoHeight?: boolean;
  striped?: boolean;
  classNames?: { row?: string; cell?: string };
  /** Live x-offset per column id while a column drag is in progress. */
  shifts?: Record<string, number>;
  draggingId?: string | null;
  extraClass?: string;
  onClick?: (e: React.MouseEvent) => void;
  /** Ref callbacks (virtualizer measuring and/or dnd-kit). */
  rowRef?: Ref<HTMLDivElement>;
  /** Extra vertical offset while the row itself is being dragged. */
  dy?: number;
  rowDragging?: boolean;
  pinnedRow?: boolean;
  win?: ColWindow;
  /** Some column merges rows: rows use `top` instead of transform so merged cells can overlap following rows. */
  rowSpanning?: boolean;
  entering?: boolean;
  /** Row is still loading (server-side row model): cells show skeletons. */
  placeholder?: boolean;
  /** A removed row fading out where it used to be. */
  /** A row kept for a moment after it left: `true` fades out in place, `"slide"` is animated by the caller (Motion). */
  ghost?: boolean | "slide";
  /** Stagger (ms) for the rise-in of rows that arrive because of a sort or filter. */
  enterDelay?: number;
  /** Column whose body cells glide into place after a column drop. */
  settleId?: string | null;
  settleGo?: boolean;
  /** Columns that just became visible (they fade in). */
  colEnter?: ReadonlySet<string>;
  /** Some other column is being dragged: neighbours glide instead of snapping. */
  columnDragging?: boolean;
  /** Render this row as one full-width cell instead of columns. */
  fullWidth?: { render: () => React.ReactNode; width: number; detail?: boolean };
}

export function BodyRow<T extends RowData>({
  table, row, index, rowIndexBase = 0, start, size, autoHeight, striped, classNames, shifts, draggingId, extraClass, onClick,
  rowRef, dy = 0, rowDragging, pinnedRow, win, rowSpanning, fullWidth, entering, enterDelay, placeholder, ghost, settleId, settleGo, colEnter, columnDragging,
}: BodyRowProps<T>) {
  const isStatic = start === undefined;
  /** Resolve col/row spans: widen column-spanning cells, drop cells another cell's column span covers. */
  const spanItems = (cells: ReturnType<typeof row.getVisibleCells>) =>
    cells
      .map((cell, i) => {
        const cs = cell.getColSpan();
        let w = cell.column.getSize();
        for (let k = 1; k < cs; k++) w += cells[i + k]?.column.getSize() ?? 0;
        return { cell, cs, rs: cell.getRowSpan(), w };
      })
      .filter((it) => it.cs !== 0);
  return (
    <div
      ref={rowRef}
      data-index={index}
      role={ghost ? "presentation" : "row"}
      aria-hidden={ghost ? true : undefined}
      aria-rowindex={ghost ? undefined : rowIndexBase + index + 1}
      aria-selected={table.options.enableRowSelection ? row.getIsSelected() : undefined}
      onClick={onClick}
      className={cx(
        "tenag__row",
        isStatic && "tenag__row--static",
        pinnedRow && "tenag__row--pinned",
        autoHeight && "tenag__row--auto",
        row.getIsGrouped() && "tenag__row--group",
        entering && "tenag__row--enter",
        ghost === true && "tenag__row--exit",
        ghost === "slide" && "tenag__row--ghost",
        rowDragging && "tenag__row--dragging",
        striped && "tenag__row--striped",
        classNames?.row,
        extraClass,
      )}
      style={{
        ...(isStatic ? null : rowSpanning ? { top: start + dy } : { transform: `translateY(${start + dy}px)` }),
        ...(autoHeight ? { minHeight: size } : { height: size }),
        ...(entering && enterDelay ? { animationDelay: `${enterDelay}ms` } : null),
      }}
    >
      {fullWidth ? (
        <FullWidthCell table={table} row={row} width={fullWidth.width} detail={fullWidth.detail}>{fullWidth.render()}</FullWidthCell>
      ) : (
      <Regions
        table={table}
        win={win}
        render={(region, w) =>
          windowed(
            spanItems(region === "start" ? row.getStartVisibleCells() : region === "end" ? row.getEndVisibleCells() : row.getCenterVisibleCells()),
            (it) => it.w,
            w,
            ({ cell, w: width, rs, cs }) => {
              if (rs === 0) {
                // covered by a merged cell above: keep the column slot, draw nothing
                return <div key={cell.id} role="presentation" aria-hidden className="tenag__cell tenag__cell--covered" style={{ width }} />;
              }
              const dx = shifts?.[cell.column.id];
              return (
                <GridCell
                  key={cell.id}
                  table={table}
                  cell={cell}
                  skeleton={placeholder}
                  spanProps={rs > 1 || cs > 1 ? { "aria-rowspan": rs > 1 ? rs : undefined, "aria-colspan": cs > 1 ? cs : undefined } : undefined}
                  className={cx(
                    "tenag__cell",
                    cell.column.getIsPinned() && "tenag__cell--pinned",
                    rs > 1 && "tenag__cell--merged",
                    draggingId === cell.column.id && "tenag__cell--dragging",
                    settleId === cell.column.id && settleGo && "tenag__cell--settle",
                    columnDragging && draggingId !== cell.column.id && "tenag__cell--glide",
                    colEnter?.has(cell.column.id) && "tenag__col-enter",
                    classNames?.cell,
                  )}
                  style={{
                    width,
                    ...(rs > 1 ? { height: rs * size, alignSelf: "flex-start" } : null),
                    ...(dx ? { transform: `translateX(${dx}px)` } : null),
                  }}
                />
              );
            },
          )
        }
      />
      )}
    </div>
  );
}

/** One cell covering the whole row; sticky so it stays in view while scrolling horizontally. */
function FullWidthCell<T extends RowData>({ table, row, width, children, detail }: { table: GridTable<T>; row: Row<GridFeatures, T>; width: number; children: React.ReactNode; detail?: boolean }) {
  const g = useGridCtx();
  const first = table.getVisibleLeafColumns().find((c) => !c.id.startsWith("__"));
  const ref = { rowId: row.id, colId: first?.id ?? "" };
  const focused = !detail && !!g?.focus && g.focus.rowId === row.id;
  return (
    <div
      id={g && first && !detail ? g.cellDomId(ref) : undefined}
      role="gridcell"
      aria-colspan={table.getVisibleLeafColumns().length}
      aria-selected={focused || undefined}
      className={cx("tenag__fullwidth", focused && "tenag__cell--focused")}
      style={{ width: width || "100%" }}
      onMouseDown={g && first && !detail ? () => g.setFocus(ref) : undefined}
    >
      {children}
    </div>
  );
}

/** A virtual body row wired to dnd-kit's vertical sortable list. */
export function SortableBodyRow<T extends RowData>({ rowRef, dragDisabledReason, ...props }: BodyRowProps<T> & { dragDisabledReason?: string }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useSortable({ id: props.row.id, disabled: !!dragDisabledReason });
  return (
    <RowDragContext.Provider value={(dragDisabledReason ? { title: dragDisabledReason, "aria-disabled": true, className: "tenag__grip--disabled" } : { ...attributes, ...listeners }) as HTMLAttributes<HTMLElement>}>
      <BodyRow
        {...props}
        rowDragging={isDragging}
        dy={transform?.y ?? 0}
        rowRef={(el) => {
          setNodeRef(el);
          if (typeof rowRef === "function") rowRef(el);
          else if (rowRef) (rowRef as { current: HTMLDivElement | null }).current = el;
        }}
      />
    </RowDragContext.Provider>
  );
}
