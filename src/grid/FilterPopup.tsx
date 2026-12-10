"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { defaultOp, filterOps, type ColumnFilterValue, type FilterCondition } from "./columnFilter";
import { DateInput } from "./DateInput";
import { OP_LABEL, needsValue, type AdvOp } from "./advanced";
import type { FilterType } from "./filters";
import type { ResolvedGridLocale } from "./locale";

/** What the filter UI edits: the first condition, plus an optional second one joined with AND / OR. */
export interface Draft {
  op: AdvOp; value: string; value2: string;
  join: "and" | "or";
  op2: AdvOp; value3: string; value4: string;
}

export const readDraft = (raw: unknown, type: FilterType): Draft => {
  const base: Draft = { op: defaultOp(type), value: "", value2: "", join: "and", op2: defaultOp(type), value3: "", value4: "" };
  if (typeof raw === "string") return { ...base, value: raw };
  if (typeof raw === "object" && raw !== null && "op" in raw) {
    const c = raw as FilterCondition & { join?: "and" | "or"; second?: FilterCondition };
    return {
      ...base, op: c.op, value: c.value ?? "", value2: c.value2 ?? "",
      join: c.join ?? "and", ...(c.second && { op2: c.second.op, value3: c.second.value ?? "", value4: c.second.value2 ?? "" }),
    };
  }
  return base;
};

const cond = (op: AdvOp, value: string, value2: string): FilterCondition | undefined => {
  if (!needsValue(op)) return { op, value: "" };
  if (value === "") return undefined;
  return { op, value, ...(op === "between" && value2 !== "" && { value2 }) };
};

/** The value stored in the grid: a plain string for the default operator alone (backward compatible), an object otherwise. */
export function toFilterValue(d: Draft, type: FilterType): ColumnFilterValue | undefined {
  const first = cond(d.op, d.value, d.value2);
  if (!first) return undefined;
  const second = cond(d.op2, d.value3, d.value4);
  if (second) return { ...first, join: d.join, second };
  return d.op === defaultOp(type) && needsValue(d.op) && d.op !== "between" ? d.value : first;
}

const firstDone = (d: Draft) => !needsValue(d.op) || d.value !== "";

/** AG Grid-style filter popup: operator dropdown, value, and an optional second condition joined by AND / OR. */
export function FilterPopup({
  x, y, type, draft, onChange, onClose, locale, label, ignore,
}: { ignore?: HTMLElement | null; x: number; y: number; type: FilterType; draft: Draft; onChange: (d: Draft, immediate?: boolean) => void; onClose: () => void; locale: ResolvedGridLocale; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x, y });
  const name = useId();
  const ops = filterOps(type);
  const opLabel = (op: AdvOp) => locale.advOperators[op] ?? OP_LABEL[op];
  
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
    setPos({ x: Math.max(4, Math.min(x, vw - r.width - 4)), y: Math.max(4, Math.min(y, vh - r.height - 4)) });
  }, [x, y, draft.op2, draft.op, firstDone(draft)]); // eslint-disable-line react-hooks/exhaustive-deps

  // keep the latest onClose without re-running the effects below (it is a new function on every render)
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // focus the first control once, when the popup opens: never again while typing
  useEffect(() => { ref.current?.querySelector<HTMLElement>("select, input")?.focus(); }, []);

  useEffect(() => {
    const close = () => closeRef.current();
    // presses on the field that opened the popup are left to its own toggle (otherwise: close on press, reopen on click)
    const away = (e: MouseEvent) => { const t = e.target as Node; if (!ref.current?.contains(t) && !ignore?.contains(t)) close(); };
    document.addEventListener("mousedown", away, true);
    window.addEventListener("resize", close);
    return () => { document.removeEventListener("mousedown", away, true); window.removeEventListener("resize", close); };
  }, []);

  const reset = () => onChange(readDraft(undefined, type), true);

  const row = (opKey: "op" | "op2", a: "value" | "value3", b: "value2" | "value4", aria: string) => (
    <div className="tenag__fpop-row">
      <span className="tenag__fselect">
        <select className="tenag__finput" aria-label={aria} value={draft[opKey]} onChange={(e) => onChange({ ...draft, [opKey]: e.target.value as AdvOp }, true)}>
          {ops.map((op) => <option key={op} value={op}>{opLabel(op)}</option>)}
        </select>
      </span>
      {needsValue(draft[opKey]) && (
        <span className="tenag__fsearch">
          {type === "date"
            ? <DateInput className="tenag__finput" aria-label={`${aria}: ${locale.advValue}`} value={draft[a]} onValue={(v) => onChange({ ...draft, [a]: v })} />
            : <input className="tenag__finput" aria-label={`${aria}: ${locale.advValue}`} placeholder={locale.advValue} type="text" value={draft[a]} onChange={(e) => onChange({ ...draft, [a]: e.target.value })} />}
          {draft[a] !== "" && (
            <button type="button" className="tenag__fclear" aria-label={`${locale.filterClear}: ${aria}`} onClick={(e) => { onChange({ ...draft, [a]: "" }, true); e.currentTarget.parentElement?.querySelector("input")?.focus(); }}>×</button>
          )}
        </span>
      )}
      {draft[opKey] === "between" && (
        <input className="tenag__finput" aria-label={`${aria}: ${locale.advValueTo}`} placeholder={locale.advValueTo} type="text" value={draft[b]} onChange={(e) => onChange({ ...draft, [b]: e.target.value })} />
      )}
    </div>
  );

  return (
    <div
      ref={ref}
      className="tenag__fpop"
      role="dialog"
      aria-label={label}
      style={{ left: pos.x, top: pos.y }}
      onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") onClose(); }}
    >
      {row("op", "value", "value2", locale.filterOperator)}
      {firstDone(draft) && (
        <>
          <div className="tenag__fpop-join" role="radiogroup" aria-label={locale.filterSecond}>
            {(["and", "or"] as const).map((j) => (
              <label key={j} className="tenag__fpop-radio">
                <input type="radio" name={name} checked={draft.join === j} onChange={() => onChange({ ...draft, join: j }, true)} />
                <span>{j === "and" ? locale.filterAnd : locale.filterOr}</span>
              </label>
            ))}
          </div>
          {row("op2", "value3", "value4", locale.filterSecond)}
        </>
      )}
      <div className="tenag__fpop-foot">
        <button type="button" className="tenag__btn" onClick={reset}>{locale.filterReset}</button>
      </div>
    </div>
  );
}
