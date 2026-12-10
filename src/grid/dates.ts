/**
 * Dates as the user sees them. A cell shows a Date in the viewer's time zone, so filtering, editing and exporting
 * must use that same local calendar day and clock; going through UTC (`toISOString`) moves them a day for anyone
 * east or west of Greenwich.
 *
 * One exception: a Date at exactly UTC midnight that is not local midnight is read as a date-only value in UTC
 * (`new Date("2024-01-02")`, or an ISO date from a server), so it keeps its calendar day and gets no time of day.
 * A real timestamp that falls exactly on UTC midnight is treated the same way; pass such values with a time zone
 * offset you control, or format them yourself.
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

interface WallClock {
  year: number;
  /** 0-based, like `Date#getMonth`. */
  month: number;
  day: number;
  hours: number;
  minutes: number;
  seconds: number;
  ms: number;
}

const isUtcMidnight = (d: Date) => d.getUTCHours() === 0 && d.getUTCMinutes() === 0 && d.getUTCSeconds() === 0 && d.getUTCMilliseconds() === 0;
const isLocalMidnight = (d: Date) => d.getHours() === 0 && d.getMinutes() === 0 && d.getSeconds() === 0 && d.getMilliseconds() === 0;

/** The calendar day and clock a Date stands for (see the note at the top of this file). */
function wallClock(d: Date): WallClock {
  if (isUtcMidnight(d) && !isLocalMidnight(d)) {
    return { year: d.getUTCFullYear(), month: d.getUTCMonth(), day: d.getUTCDate(), hours: 0, minutes: 0, seconds: 0, ms: 0 };
  }
  return {
    year: d.getFullYear(), month: d.getMonth(), day: d.getDate(),
    hours: d.getHours(), minutes: d.getMinutes(), seconds: d.getSeconds(), ms: d.getMilliseconds(),
  };
}

const formatDay = (c: WallClock) => `${pad(c.year, 4)}-${pad(c.month + 1)}-${pad(c.day)}`;
const hasClock = (c: WallClock) => c.hours !== 0 || c.minutes !== 0 || c.seconds !== 0 || c.ms !== 0;

/** "YYYY-MM-DD" of the value's calendar day, or "" when the value is not a date. */
export function dayKey(value: unknown): string {
  const d = toDate(value);
  return d ? formatDay(wallClock(d)) : "";
}

export const hasTimeOfDay = (d: Date) => hasClock(wallClock(d));

/**
 * Text for CSV and the clipboard, in the wall-clock time the cell stands for: "YYYY-MM-DD" at midnight,
 * otherwise "YYYY-MM-DD HH:mm:ss" (with ".sss" only when there are milliseconds). Spreadsheets read both as dates.
 */
export function formatDateText(d: Date): string {
  const c = wallClock(d);
  const day = formatDay(c);
  if (!hasClock(c)) return day;
  return `${day} ${pad(c.hours)}:${pad(c.minutes)}:${pad(c.seconds)}${c.ms ? `.${pad(c.ms, 3)}` : ""}`;
}

/** Excel serial number (days since 1899-12-30) of the wall-clock time. Excel dates carry no time zone. */
export function excelSerial(d: Date): number {
  const c = wallClock(d);
  return Date.UTC(c.year, c.month, c.day, c.hours, c.minutes, c.seconds, c.ms) / MS_PER_DAY + EXCEL_EPOCH_OFFSET;
}

// ---- dd/mm/yyyy text entry -------------------------------------------------------------------------------------
// Native date inputs show the browser's locale format and cannot be forced, so date fields are text boxes that always
// read and show dd/mm/yyyy, while the grid keeps storing ISO yyyy-mm-dd.

/** "2024-03-05" -> "05/03/2024"; anything else -> "". */
export function isoToDmy(iso: string): string {
  const m = DATE_ONLY.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}

/** "05/03/2024" -> "2024-03-05"; undefined when it is not a complete, real calendar date. */
export function dmyToIso(text: string): string | undefined {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!m) return undefined;
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  return date.getFullYear() === y && date.getMonth() === mo - 1 && date.getDate() === d ? `${m[3]}-${m[2]}-${m[1]}` : undefined;
}

/** Keeps digits only and inserts the slashes as you type: "0503" -> "05/03", "05032024" -> "05/03/2024". */
export function maskDmy(text: string): string {
  const d = text.replace(/\D/g, "").slice(0, 8);
  return d.length <= 2 ? d : d.length <= 4 ? `${d.slice(0, 2)}/${d.slice(2)}` : `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}
