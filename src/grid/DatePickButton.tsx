"use client";

import { useRef } from "react";

const CalendarIcon = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden focusable="false">
    <rect x="2" y="3" width="12" height="11" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
    <path d="M2 7h12M5.5 1.5v3M10.5 1.5v3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/**
 * Opens the browser's calendar for a dd/mm/yyyy text box. The calendar is a hidden native date input, so the text box
 * keeps control of the format. Mouse down is cancelled so the text box keeps focus (an open cell editor would otherwise commit).
 */
export function DatePickButton({ value, onPick, label }: { value: string; onPick: (iso: string) => void; label: string }) {
  const native = useRef<HTMLInputElement>(null);
  const open = () => {
    const el = native.current;
    if (!el) return;
    try { el.showPicker(); } catch { el.focus(); el.click(); }
  };
  return (
    <>
      <button type="button" tabIndex={-1} className="tenag__datebtn" aria-label={label} title={label} onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.stopPropagation(); open(); }}>
        <CalendarIcon />
      </button>
      <input
        ref={native}
        type="date"
        tabIndex={-1}
        aria-hidden
        className="tenag__datenative"
        value={value}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => { if (e.target.value) onPick(e.target.value); }}
      />
    </>
  );
}
