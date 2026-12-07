"use client";

import { useEffect, useRef, useState } from "react";
import type { ColumnMetaOptions } from "./filters";

interface Props {
  value: unknown;
  /** A typed printable key replaces the content (AG Grid behaviour). */
  initial?: string;
  meta: ColumnMetaOptions;
  row: unknown;
  label: string;
  onCommit(value: unknown, move: { dr: number; dc: number }): void;
  onCancel(): void;
}

const toInput = (v: unknown, type: string) => {
  if (v == null) return "";
  if (type === "date") { const d = v instanceof Date ? v : new Date(v as string); return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10); }
  return String(v);
};

export function CellEditor({ value, initial, meta, row, label, onCommit, onCancel }: Props) {
  const type = meta.editor ?? "text";
  const [draft, setDraft] = useState(initial !== undefined ? initial : toInput(value, type));
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement & HTMLSelectElement>(null);
  const done = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    if (initial !== undefined) el.setSelectionRange?.(el.value.length, el.value.length);
    else el.select?.();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const parse = (): unknown => {
    if (type === "number") return draft.trim() === "" ? null : Number(draft);
    if (type === "date") return draft === "" ? null : draft;
    return draft;
  };

  const tryCommit = (move: { dr: number; dc: number }, fromBlur = false) => {
    if (done.current) return;
    const v = parse();
    if (type === "number" && v !== null && Number.isNaN(v)) { if (fromBlur) { done.current = true; onCancel(); } else setError("Not a number"); return; }
    const msg = meta.validate?.(v, row);
    if (msg) { if (fromBlur) { done.current = true; onCancel(); } else setError(msg); return; }
    done.current = true;
    onCommit(v, move);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === "Escape") { e.preventDefault(); done.current = true; onCancel(); }
    else if (e.key === "Enter" && (type !== "largeText" || e.ctrlKey || e.metaKey)) { e.preventDefault(); tryCommit({ dr: e.shiftKey ? -1 : 1, dc: 0 }); }
    else if (e.key === "Tab") { e.preventDefault(); tryCommit({ dr: 0, dc: e.shiftKey ? -1 : 1 }); }
  };

  const common = {
    ref,
    className: "tenag__editor",
    "aria-label": label,
    "aria-invalid": error ? true : undefined,
    title: error ?? undefined,
    onKeyDown,
    onBlur: () => tryCommit({ dr: 0, dc: 0 }, true),
    onClick: (e: React.MouseEvent) => e.stopPropagation(),
  };

  if (type === "select") {
    const opts = (meta.options ?? []).map((o) => (typeof o === "string" ? { label: o, value: o } : o));
    return (
      <select {...(common as object)} value={draft} onChange={(e) => { setDraft(e.target.value); setError(null); }}>
        {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    );
  }
  if (type === "largeText") {
    return <textarea {...(common as object)} rows={3} value={draft} onChange={(e) => { setDraft(e.target.value); setError(null); }} />;
  }
  return (
    <input
      {...(common as object)}
      type={type === "number" ? "number" : type === "date" ? "date" : "text"}
      value={draft}
      onChange={(e) => { setDraft(e.target.value); setError(null); }}
    />
  );
}
