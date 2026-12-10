"use client";

import { useEffect, useState } from "react";
import { DatePickButton } from "./DatePickButton";
import { useGridLocale } from "./context";
import { dmyToIso, isoToDmy, maskDmy } from "./dates";

/**
 * A date text box that always shows dd/mm/yyyy (a native date input follows the browser's locale instead).
 * `value` and `onValue` use ISO yyyy-mm-dd; `onValue` gets "" until the text is a complete, real date.
 */
export function DateInput({
  value, onValue, className, "aria-label": ariaLabel,
}: { value: string; onValue: (iso: string) => void; className?: string; "aria-label"?: string }) {
  const [text, setText] = useState(() => isoToDmy(value));
  // follow outside changes (Reset, clear all, restored state), but not our own echo while a date is half typed
  useEffect(() => {
    if ((dmyToIso(text) ?? "") !== value) setText(isoToDmy(value));
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  const locale = useGridLocale();
  const set = (iso: string) => { setText(isoToDmy(iso)); onValue(iso); };
  return (
    <span className="tenag__fdate">
      <input
        className={className}
        aria-label={ariaLabel}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="dd/mm/yyyy"
        maxLength={10}
        value={text}
        onChange={(e) => { const t = maskDmy(e.target.value); setText(t); onValue(dmyToIso(t) ?? ""); }}
      />
      <DatePickButton value={dmyToIso(text) ?? ""} onPick={set} label={locale.pickDate} />
    </span>
  );
}
