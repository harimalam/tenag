import { dayKey } from "./dates";
import type { ColumnMetaOptions } from "./filters";
import type { CellEditEvent } from "./interaction";

/** Keys that would write to an object's prototype instead of the row. */
const UNSAFE_KEYS = new Set(["__proto__", "prototype", "constructor"]);

function setIn(target: unknown, keys: readonly string[], value: unknown): unknown {
  const [key, ...rest] = keys as [string, ...string[]];
  const base = target !== null && typeof target === "object" ? (target as Record<string, unknown>) : {};
  const copy: Record<string, unknown> = Array.isArray(base) ? ([...base] as unknown as Record<string, unknown>) : { ...base };
  copy[key] = rest.length ? setIn(base[key], rest, value) : value;
  return copy;
}

/**
 * Return a copy of `row` with the edited value written where the column reads it (`edit.field`, a dotted path such
 * as "address.city" is followed level by level, copying each one). The original row is never mutated.
 *
 * Throws for a column without an `accessorKey` (one that uses `accessorFn`): the grid cannot know which field such a
 * column shows, so write that edit to your row yourself.
 */
export function applyCellEdit<T>(row: T, edit: Pick<CellEditEvent<T>, "columnId" | "field" | "newValue">): T {
  if (!edit.field) {
    throw new Error(`[tenag] applyCellEdit: column "${edit.columnId}" has no accessorKey, so the field to update is unknown. Update the row yourself.`);
  }
  const keys = edit.field.split(".");
  if (keys.some((k) => k === "" || UNSAFE_KEYS.has(k))) {
    throw new Error(`[tenag] applyCellEdit: "${edit.field}" is not a valid field path.`);
  }
  return setIn(row, keys, edit.newValue) as T;
}

export type ParsedCellText = { ok: true; value: unknown } | { ok: false };

/** Plain decimal notation only: no "Infinity", hex ("0x10"), binary or thousands separators. */
const DECIMAL = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;
/** An ISO calendar day, optionally followed by a time and offset that a date column does not keep. */
const ISO_DAY = /^(\d{4}-\d{2}-\d{2})(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/i;
const CHECKBOX_TEXT: Record<string, boolean> = { true: true, yes: true, 1: true, false: false, no: false, 0: false };

/** Number typed or pasted into a number cell: null when blank, NaN when it is not a finite decimal number. */
export function parseNumberText(text: string): number | null {
  const t = text.trim();
  if (t === "") return null;
  const n = Number(t);
  return DECIMAL.test(t) && Number.isFinite(n) ? n : Number.NaN;
}

/**
 * Turn pasted text into the value the column's editor would produce, so a paste cannot store what the editor would
 * refuse; text that does not fit is rejected and the cell is left as it was.
 *
 * - number: a finite decimal number ("1.5", "-2", "1e3"); blank clears the cell to null.
 * - date: an ISO day, "YYYY-MM-DD", stored as such. A time after it ("2024-01-02 09:30", what the grid copies from a
 *   date-time cell) is dropped, since date cells hold days. Other formats ("01/02/2024") are rejected because their
 *   day/month order is ambiguous. Blank clears the cell to null.
 * - checkbox: true/yes/1 or false/no/0 (any case); blank clears to false.
 * - select: one of the options, by value or label.
 * - `validate` gets the last word.
 */
export function parseCellText(meta: ColumnMetaOptions, text: string, row: unknown): ParsedCellText {
  const t = text.trim();
  let value: unknown = text;
  if (meta.editor === "number") {
    value = parseNumberText(t);
    if (Number.isNaN(value)) return { ok: false };
  } else if (meta.editor === "date") {
    const day = ISO_DAY.exec(t)?.[1];
    value = t === "" ? null : day ? dayKey(day) : "";
    if (value === "") return { ok: false };
  } else if (meta.editor === "checkbox") {
    const key = t.toLowerCase();
    if (key !== "" && !(key in CHECKBOX_TEXT)) return { ok: false };
    value = CHECKBOX_TEXT[key] ?? false;
  } else if (meta.editor === "select" && meta.options) {
    const option = meta.options.map((o) => (typeof o === "string" ? { label: o, value: o } : o)).find((o) => o.value === t || o.label === t);
    if (!option) return { ok: false };
    value = option.value;
  }
  return meta.validate?.(value, row) ? { ok: false } : { ok: true, value };
}

/** What Delete leaves in a cell: null for number and date columns, false for checkboxes, else "". */
export function emptyCellValue(meta: ColumnMetaOptions): unknown {
  if (meta.editor === "number" || meta.editor === "date") return null;
  if (meta.editor === "checkbox") return false;
  return "";
}
