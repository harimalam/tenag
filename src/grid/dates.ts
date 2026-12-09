/**
 * Dates as the user sees them. A cell shows a Date in the viewer's time zone, so filtering, editing and exporting
 * must use that same local calendar day and clock; going through UTC (`toISOString`) moves them a day for anyone
 * east or west of Greenwich.
 */

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;
/** Days from Excel's day zero (1899-12-30) to 1970-01-01. */
const EXCEL_EPOCH_OFFSET = 25_569;

const pad = (n: number, width = 2) => String(n).padStart(width, "0");

/**
 * Read a cell or filter value as a Date. A date-only string ("2024-01-02") is that calendar day at local midnight,
 * not UTC midnight as `new Date()` would read it. Returns undefined for blanks and anything that is not a valid date.
 */
export function toDate(value: unknown): Date | undefined {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? undefined : value;
  if (typeof value === "string") {
    const m = DATE_ONLY.exec(value);
    if (m) {
      const [y, mo, d] = [Number(m[1]), Number(m[2]) - 1, Number(m[3])];
      const date = new Date(y, mo, d);
      // reject rollovers such as 2024-02-30 -> 2024-03-01
      return date.getFullYear() === y && date.getMonth() === mo && date.getDate() === d ? date : undefined;
    }
    if (value.trim() === "") return undefined;
  } else if (typeof value !== "number") {
    return undefined;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** "YYYY-MM-DD" of the local calendar day, or "" when the value is not a date. */
export function dayKey(value: unknown): string {
  const d = toDate(value);
  return d ? `${pad(d.getFullYear(), 4)}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` : "";
}

export const hasTimeOfDay = (d: Date) => d.getHours() !== 0 || d.getMinutes() !== 0 || d.getSeconds() !== 0 || d.getMilliseconds() !== 0;

/**
 * Text for CSV and the clipboard, in local time so it matches the cell: "YYYY-MM-DD" at midnight,
 * otherwise "YYYY-MM-DD HH:mm:ss" (with ".sss" only when there are milliseconds). Spreadsheets read both as dates.
 */
export function formatDateText(d: Date): string {
  const day = dayKey(d);
  if (!hasTimeOfDay(d)) return day;
  const ms = d.getMilliseconds();
  return `${day} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}${ms ? `.${pad(ms, 3)}` : ""}`;
}

/** Excel serial number (days since 1899-12-30) of the local wall-clock time. Excel dates carry no time zone. */
export function excelSerial(d: Date): number {
  const wallClock = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds());
  return wallClock / MS_PER_DAY + EXCEL_EPOCH_OFFSET;
}
