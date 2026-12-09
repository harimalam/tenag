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
