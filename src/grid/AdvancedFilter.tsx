"use client";

import { useEffect, useRef, useState } from "react";
import { OPS, OP_LABEL, needsValue, type AdvCondition, type AdvGroup, type AdvOp } from "./advanced";
import { DateInput } from "./DateInput";
import type { FilterType } from "./filters";
import type { ResolvedGridLocale } from "./locale";

export interface AdvColumn { id: string; label: string; type: FilterType }

const emptyGroup = (): AdvGroup => ({ type: "group", join: "and", items: [] });

function Editor({ group, columns, locale, onChange, onRemove, depth }: {
  group: AdvGroup; columns: AdvColumn[]; locale: ResolvedGridLocale; onChange: (g: AdvGroup) => void; onRemove?: () => void; depth: number;
}) {
  const typeOf = (id: string) => columns.find((c) => c.id === id)?.type ?? "text";
  const setItem = (i: number, it: AdvCondition | AdvGroup) => onChange({ ...group, items: group.items.map((x, k) => (k === i ? it : x)) });
  const removeItem = (i: number) => onChange({ ...group, items: group.items.filter((_, k) => k !== i) });
  const addCondition = () => {
    const col = columns[0];
    if (!col) return;
    onChange({ ...group, items: [...group.items, { type: "cond", column: col.id, op: OPS[col.type][0]!, value: "" }] });
  };

  return (
    <div className="tenag__adv-group" role="group" aria-label={depth === 0 ? locale.advancedFilter : locale.advGroup}>
      <div className="tenag__adv-head">
        <select aria-label={locale.advMatch} className="tenag__finput" value={group.join} onChange={(e) => onChange({ ...group, join: e.target.value as "and" | "or" })}>
          <option value="and">{locale.advAnd}</option>
          <option value="or">{locale.advOr}</option>
        </select>
        {onRemove && <button type="button" className="tenag__link" onClick={onRemove}>{locale.advRemove}</button>}
      </div>
      {group.items.map((it, i) =>
        it.type === "group" ? (
          <Editor key={i} group={it} columns={columns} locale={locale} depth={depth + 1} onChange={(g) => setItem(i, g)} onRemove={() => removeItem(i)} />
        ) : (
          <div key={i} className="tenag__adv-row">
            <select aria-label={locale.advColumn} className="tenag__finput" value={it.column} onChange={(e) => {
              const t = typeOf(e.target.value);
              setItem(i, { ...it, column: e.target.value, op: OPS[t].includes(it.op) ? it.op : OPS[t][0]!, value: "", value2: "" });
            }}>
              {columns.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
            <select aria-label={locale.advOperator} className="tenag__finput" value={it.op} onChange={(e) => setItem(i, { ...it, op: e.target.value as AdvOp })}>
              {OPS[typeOf(it.column)].map((o) => <option key={o} value={o}>{locale.advOperators[o] ?? OP_LABEL[o]}</option>)}
            </select>
            {needsValue(it.op) && (
              typeOf(it.column) === "date"
                ? <DateInput aria-label={locale.advValue} className="tenag__finput" value={it.value ?? ""} onValue={(v) => setItem(i, { ...it, value: v })} />
                : <input
                    aria-label={locale.advValue} className="tenag__finput" value={it.value ?? ""}
                    type={typeOf(it.column) === "number" ? "number" : "text"}
                    onChange={(e) => setItem(i, { ...it, value: e.target.value })}
                  />
            )}
            {it.op === "between" && (
              <input aria-label={locale.advValueTo} className="tenag__finput" type="number" value={it.value2 ?? ""} onChange={(e) => setItem(i, { ...it, value2: e.target.value })} />
            )}
            <button type="button" className="tenag__link" aria-label={locale.advRemove} onClick={() => removeItem(i)}>✕</button>
          </div>
        ),
      )}
      <div className="tenag__adv-actions">
        <button type="button" className="tenag__link" onClick={addCondition}>{locale.advAddCondition}</button>
        <button type="button" className="tenag__link" onClick={() => onChange({ ...group, items: [...group.items, emptyGroup()] })}>{locale.advAddGroup}</button>
      </div>
    </div>
  );
}

/** Toolbar button + panel to build nested AND/OR conditions. Applies live. */
export function AdvancedFilter({ columns, value, onChange, locale }: {
  columns: AdvColumn[]; value: AdvGroup | null; onChange: (g: AdvGroup | null) => void; locale: ResolvedGridLocale;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const count = value?.items.length ?? 0;

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!panel.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    document.addEventListener("mousedown", away, true);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away, true); document.removeEventListener("keydown", esc); };
  }, [open]);

  return (
    <>
      <button ref={btn} type="button" className="tenag__btn" aria-haspopup="dialog" aria-expanded={open} onClick={() => {
        const r = btn.current!.getBoundingClientRect();
        setPos({ x: Math.max(8, Math.min(r.left, document.documentElement.clientWidth - 560)), y: r.bottom + 4 });
        setOpen((o) => !o);
      }}>
        {locale.advancedFilter}{count > 0 ? ` (${count})` : ""}
      </button>
      {open && (
        <div ref={panel} className="tenag__adv" role="dialog" aria-label={locale.advancedFilter} style={{ left: pos.x, top: pos.y }}>
          <Editor group={value ?? emptyGroup()} columns={columns} locale={locale} depth={0} onChange={(g) => onChange(g.items.length ? g : null)} />
          <div className="tenag__adv-actions">
            <button type="button" className="tenag__link" onClick={() => onChange(null)}>{locale.clearAll}</button>
          </div>
        </div>
      )}
    </>
  );
}
