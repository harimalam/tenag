import { afterEach, describe, expect, it, vi } from "vitest";
import { dayKey, excelSerial, formatDateText, toDate } from "../src/grid/dates";
import { csvEscape } from "../src/grid/csv";
import { evalCondition } from "../src/grid/advanced";
import { buildXlsx } from "../src";

/** Node re-reads TZ when it is assigned, so a test can move the process to another zone. */
const inZone = (tz: string) => vi.stubEnv("TZ", tz);
afterEach(() => { vi.unstubAllEnvs(); });

const sheetOf = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

/** Minutes `getTimezoneOffset()` returns in January, which proves the zone switch took effect. */
const ZONES = { "Asia/Kolkata": -330, "America/New_York": 300, UTC: 0 } as const;

describe.each(Object.keys(ZONES) as (keyof typeof ZONES)[])("dates in %s", (tz) => {
  it("runs in that zone", () => {
    inZone(tz);
    expect(new Date(2024, 0, 2).getTimezoneOffset()).toBe(ZONES[tz]);
  });

  it("keep the local calendar day for filters, editor and exports", () => {
    inZone(tz);
    const midnight = new Date(2024, 0, 2); // local midnight, as a date picker produces
    expect(dayKey(midnight)).toBe("2024-01-02");
    expect(csvEscape(midnight, ",", true)).toBe("2024-01-02");
    expect(evalCondition({ type: "cond", column: "d", op: "on", value: "2024-01-02" }, midnight, "date")).toBe(true);
    expect(excelSerial(midnight)).toBe(45293);
    expect(sheetOf(buildXlsx([["When"], [midnight]]))).toContain('<c r="A2" s="2"><v>45293</v></c>');
  });

  it("read date-only strings as that calendar day, not UTC midnight", () => {
    inZone(tz);
    expect(dayKey("2024-01-02")).toBe("2024-01-02");
    expect(toDate("2024-01-02")?.getDate()).toBe(2);
  });

  it("keep the wall-clock time of date-times", () => {
    inZone(tz);
    const at = new Date(2024, 0, 2, 9, 30, 15);
    expect(formatDateText(at)).toBe("2024-01-02 09:30:15");
    expect(excelSerial(at)).toBeCloseTo(45293 + (9 * 3600 + 30 * 60 + 15) / 86400, 9);
    expect(sheetOf(buildXlsx([["When"], [at]]))).toMatch(/<c r="A2" s="3"><v>45293\.39/);
  });
});

describe("toDate", () => {
  it("rejects blanks, invalid strings and impossible days", () => {
    for (const v of [null, undefined, "", "  ", "not a date", "2024-02-30", {}, true]) expect(toDate(v)).toBeUndefined();
  });
  it("keeps milliseconds in text only when present", () => {
    expect(formatDateText(new Date(2024, 0, 2, 0, 0, 0, 5))).toBe("2024-01-02 00:00:00.005");
  });
});
