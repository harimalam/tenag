"use client";

import { useEffect, useRef, useState } from "react";
import type { Column, RowData } from "@tanstack/react-table";
import type { GridFeatures } from "./features";
import { getMeta, type FilterType } from "./filters";
import { defaultOp } from "./columnFilter";
import { FilterPopup, readDraft, toFilterValue, type Draft } from "./FilterPopup";
import { OP_LABEL, needsValue, type AdvOp } from "./advanced";
import { DateInput } from "./DateInput";
import { SetFilter } from "./SetFilter";
import { Regions, cellStyle, windowed } from "./parts";
import type { ColWindow } from "./colWindow";
import type { ResolvedGridLocale } from "./locale";
import type { GridTable } from "./useGrid";

const FunnelIcon = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden focusable="false">
    <path d="M2.5 3.5h11M4.5 8h7M6.5 12.5h3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

function FilterInput<T extends RowData>({ column, locale, debounce, operators }: { column: Column<GridFeatures, T, unknown>; locale: ResolvedGridLocale; debounce: number; operators: boolean }) {
  const type = getMeta(column.columnDef).filterType ?? "text";
  const raw = column.getFilterValue();
  const externalKey = JSON.stringify(raw ?? null);
  const [draft, setDraft] = useState(() => readDraft(raw, type));
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const field = useRef<HTMLDivElement>(null);
  // last value this input pushed into the grid; lets us tell our own echo from an outside change (clear all, restore)
  const sent = useRef(externalKey);

  useEffect(() => {
    if (externalKey !== sent.current) { sent.current = externalKey; setDraft(readDraft(raw, type)); }
  }, [externalKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const push = (next: Draft, immediate = false) => {
    setDraft(next);
    const value = toFilterValue(next, type);
    const key = JSON.stringify(value ?? null);
    if (key === sent.current) return;
    const apply = () => { sent.current = key; column.setFilterValue(value); };
    if (immediate) apply(); else { clearTimeout(timer.current); timer.current = setTimeout(apply, debounce); }
  };
  const header = typeof column.columnDef.header === "string" ? column.columnDef.header : column.id;
  const label = `${locale.filterBy} ${header}`;
  const opLabel = (op: AdvOp) => locale.advOperators[op] ?? OP_LABEL[op];

  if (type === "boolean") {
    return (
      <select className="tenag__finput" aria-label={label} value={draft.value} onChange={(e) => push({ ...draft, value: e.target.value }, true)}>
        <option value="">{locale.all}</option>
        <option value="true">{locale.yes}</option>
        <option value="false">{locale.no}</option>
      </select>
    );
  }

  const inputType = "text";
  const stored = toFilterValue(draft, type);
  const second = typeof stored === "object" && stored !== null ? stored.second : undefined;
  // values only, like a spreadsheet: an operator is spelled out only when it is not the column's default
  const part = (op: AdvOp, v: string, v2?: string) =>
    !needsValue(op) ? opLabel(op) : `${op === defaultOp(type) ? "" : `${opLabel(op)} `}${v}${op === "between" && v2 ? ` – ${v2}` : ""}`;
  const full = (op: AdvOp, v: string, v2?: string) => (needsValue(op) ? `${opLabel(op)} ${v}${op === "between" && v2 ? ` – ${v2}` : ""}` : opLabel(op));
  const join = draft.join === "or" ? locale.filterOr : locale.filterAnd;
  // two conditions do not fit a value box: show them as text, and open the popup to edit
  const summary = second ? `${part(draft.op, draft.value, draft.value2)} ${join} ${part(second.op, second.value, second.value2)}` : undefined;
  const summaryTitle = second ? `${full(draft.op, draft.value, draft.value2)} ${join} ${full(second.op, second.value, second.value2)}` : undefined;
  const togglePopup = (el: HTMLElement) => { if (menu) { setMenu(null); return; } const r = el.getBoundingClientRect(); setMenu({ x: r.left, y: r.bottom + 4 }); };
  const active = draft.op !== defaultOp(type) || draft.value !== "" || draft.value3 !== "";
  return (
    <div className="tenag__ffield" ref={field}>
      {summary && (
        <input className="tenag__finput tenag__finput--summary" aria-label={label} title={summaryTitle} readOnly value={summary} onClick={(e) => togglePopup(e.currentTarget)} />
      )}
      {!summary && needsValue(draft.op) && (
        type === "date"
          ? <DateInput className="tenag__finput" aria-label={label} value={draft.value} onValue={(v) => push({ ...draft, value: v })} />
          : <input className="tenag__finput" aria-label={label} type={inputType} value={draft.value} onChange={(e) => push({ ...draft, value: e.target.value })} />
      )}
      {!summary && draft.op === "between" && (
        <input className="tenag__finput" aria-label={`${label} ${locale.advValueTo}`} type={inputType} value={draft.value2} onChange={(e) => push({ ...draft, value2: e.target.value })} />
      )}
      {!summary && !needsValue(draft.op) && <span className="tenag__fnote">{opLabel(draft.op)}</span>}
      {operators && <button
        type="button"
        className={`tenag__fop${draft.op !== defaultOp(type) ? " tenag__fop--set" : ""}`}
        aria-label={`${locale.filterOperator}: ${header}, ${opLabel(draft.op)}`}
        title={opLabel(draft.op)}
        aria-haspopup="dialog"
        data-active={active || undefined}
        onClick={(e) => togglePopup(e.currentTarget)}
      >
        <FunnelIcon />
      </button>}
      {operators && menu && (
        <FilterPopup
          x={menu.x}
          y={menu.y}
          type={type}
          draft={draft}
          ignore={field.current}
          onChange={push}
          onClose={() => setMenu(null)}
          locale={locale}
          label={`${locale.filterBy} ${header}`}
        />
      )}
    </div>
  );
}

export function FilterRow<T extends RowData>({
  table, locale, debounce = 250, win, rowIndex, shifts, draggingId, operators = true,
}: { table: GridTable<T>; locale: ResolvedGridLocale; debounce?: number; win?: ColWindow; rowIndex: number; /** Live x-offset per column id while a column is being dragged. */ shifts?: Record<string, number>; draggingId?: string | null; operators?: boolean }) {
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
                className={["tenag__fcell", column.getIsPinned() && "tenag__hcell--pinned", shifts && draggingId !== column.id && "tenag__cell--glide", draggingId === column.id && "tenag__fcell--dragging"].filter(Boolean).join(" ")}
                style={{ ...cellStyle(column), ...(shifts?.[column.id] ? { transform: `translateX(${shifts[column.id]}px)` } : null) }}
              >
                {column.getCanFilter() ? (getMeta(column.columnDef).filterType === "set" ? <SetFilter column={column} table={table} locale={locale} /> : <FilterInput column={column} locale={locale} debounce={debounce} operators={operators} />) : null}
              </div>
            ),
          )
        }
      />
    </div>
  );
}
