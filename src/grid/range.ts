/** Pure helpers for range selection, ranged paste and the fill handle. */

/** Parse clipboard text (TSV, as spreadsheets copy) into a matrix. A trailing newline does not add a row. */
export function parseTsv(text: string): string[][] {
  const rows = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  if (rows.length > 1 && rows[rows.length - 1] === "") rows.pop();
  return rows.map((r) => r.split("\t"));
}

export function toTsv(matrix: string[][]): string {
  return matrix.map((r) => r.map((c) => c.replace(/[\t\r\n]+/g, " ")).join("\t")).join("\n");
}

/**
 * Values for `count` cells continuing `source` (the selected block along one lane).
 * Two or more numbers with a constant step continue the series; anything else repeats the pattern.
 * `backwards` fills upward / leftward: results are ordered nearest-to-source first.
 */
export function fillValues(source: unknown[], count: number, backwards = false): unknown[] {
  if (source.length === 0 || count <= 0) return [];
  const seq = backwards ? [...source].reverse() : source;
  const nums = seq.every((v) => typeof v === "number" && Number.isFinite(v)) ? (seq as number[]) : null;
  if (nums && nums.length >= 2) {
    const step = nums[1]! - nums[0]!;
    const regular = nums.every((v, i) => i === 0 || Math.abs(v - nums[i - 1]! - step) < 1e-9);
    if (regular) {
      const last = nums[nums.length - 1]!;
      return Array.from({ length: count }, (_, i) => last + step * (i + 1));
    }
  }
  return Array.from({ length: count }, (_, i) => seq[i % seq.length]);
}

export interface Rect { r0: number; r1: number; c0: number; c1: number }

export const rectOf = (ar: number, ac: number, hr: number, hc: number): Rect => ({
  r0: Math.min(ar, hr), r1: Math.max(ar, hr), c0: Math.min(ac, hc), c1: Math.max(ac, hc),
});

/** The rectangle a fill drag from `rect` to the pointer cell (tr, tc) would cover (rect included), or null. */
export function fillRect(rect: Rect, tr: number, tc: number): { full: Rect; dir: "down" | "up" | "right" | "left" } | null {
  const dRow = tr > rect.r1 ? tr - rect.r1 : tr < rect.r0 ? rect.r0 - tr : 0;
  const dCol = tc > rect.c1 ? tc - rect.c1 : tc < rect.c0 ? rect.c0 - tc : 0;
  if (dRow === 0 && dCol === 0) return null;
  if (dRow >= dCol) return tr > rect.r1 ? { full: { ...rect, r1: tr }, dir: "down" } : { full: { ...rect, r0: tr }, dir: "up" };
  return tc > rect.c1 ? { full: { ...rect, c1: tc }, dir: "right" } : { full: { ...rect, c0: tc }, dir: "left" };
}
