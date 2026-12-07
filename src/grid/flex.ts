import type { GridColumnDef } from "./types";
import type { RowData } from "@tanstack/react-table";
import { getMeta } from "./filters";

export interface FlexColumn {
  id: string;
  /** Base width (the column's `size`). Used when the column is fixed. */
  size: number;
  flex?: number;
  min: number;
  max: number;
}

const DEFAULT_SIZE = 150;
const DEFAULT_MIN = 50;

/** Column id the same way TanStack derives it for a definition. */
export function defId(def: { id?: string; accessorKey?: unknown }): string | undefined {
  return def.id ?? (typeof def.accessorKey === "string" ? def.accessorKey.replace(/\./g, "_") : undefined);
}

/** Flatten column groups into leaf columns with their flex settings. */
export function collectLeaves<T extends RowData>(cols: GridColumnDef<T>[], out: FlexColumn[] = []): FlexColumn[] {
  for (const c of cols) {
    const def = c as GridColumnDef<T> & { columns?: GridColumnDef<T>[]; size?: number; minSize?: number; maxSize?: number };
    if (def.columns) { collectLeaves(def.columns, out); continue; }
    const id = defId(def as { id?: string; accessorKey?: unknown });
    if (!id) continue;
    const meta = getMeta(def);
    out.push({
      id,
      size: def.size ?? DEFAULT_SIZE,
      flex: meta.flex && meta.flex > 0 ? meta.flex : undefined,
      min: meta.minWidth ?? def.minSize ?? DEFAULT_MIN,
      max: meta.maxWidth ?? def.maxSize ?? Infinity,
    });
  }
  return out;
}

/**
 * CSS-flex-like sizing: columns without `flex` (and columns the user resized) keep a fixed width; the
 * remaining width is shared by flex weight, with min/max clamping that re-distributes the leftover.
 * The result always adds up to the container width when there is room.
 */
export function computeFlexSizes(
  containerWidth: number,
  columns: FlexColumn[],
  userSizing: Record<string, number> = {},
): Record<string, number> {
  if (containerWidth <= 0) return {};
  const flexCols = columns.filter((c) => c.flex && userSizing[c.id] === undefined);
  if (flexCols.length === 0) return {};

  const fixedTotal = columns.reduce((n, c) => n + (flexCols.includes(c) ? 0 : (userSizing[c.id] ?? c.size)), 0);
  let available = containerWidth - fixedTotal;
  const sizes: Record<string, number> = {};

  // not enough room: every flex column falls back to its minimum (the grid scrolls horizontally)
  if (available <= flexCols.reduce((n, c) => n + c.min, 0)) {
    for (const c of flexCols) sizes[c.id] = c.min;
    return sizes;
  }

  let pool = flexCols.slice();
  for (let guard = 0; guard < flexCols.length + 1 && pool.length; guard++) {
    const totalFlex = pool.reduce((n, c) => n + c.flex!, 0);
    const frozen: FlexColumn[] = [];
    for (const c of pool) {
      const raw = (available * c.flex!) / totalFlex;
      if (raw < c.min) { sizes[c.id] = c.min; frozen.push(c); }
      else if (raw > c.max) { sizes[c.id] = c.max; frozen.push(c); }
    }
    if (frozen.length === 0) {
      for (const c of pool) sizes[c.id] = (available * c.flex!) / totalFlex;
      break;
    }
    for (const c of frozen) available -= sizes[c.id]!;
    pool = pool.filter((c) => !frozen.includes(c));
  }

  // whole pixels, remainder to the last unclamped column so the total is exact
  const ids = flexCols.map((c) => c.id);
  for (const id of ids) sizes[id] = Math.floor(sizes[id]!);
  const target = containerWidth - fixedTotal;
  let diff = target - ids.reduce((n, id) => n + sizes[id]!, 0);
  for (let i = ids.length - 1; i >= 0 && diff > 0; i--) {
    const c = flexCols[i]!;
    const room = c.max - sizes[c.id]!;
    const add = Math.min(diff, Math.max(0, room));
    sizes[c.id]! += add;
    diff -= add;
  }
  return sizes;
}
