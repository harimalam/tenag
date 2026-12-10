"use client";

import { useEffect, useState } from "react";

/** One switch for light and dark. The initial class is set by the inline script in layout.tsx. */
export function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try { localStorage.setItem("tenag-theme", next ? "dark" : "light"); } catch { /* private mode */ }
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      onClick={toggle}
      className="group relative inline-flex h-8 w-16 items-center rounded-full border border-slate-300 bg-slate-100 p-1 transition-colors hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-500"
    >
      <svg viewBox="0 0 24 24" aria-hidden className="absolute left-2 h-4 w-4 text-amber-500 transition-opacity duration-200 dark:opacity-40" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
      <svg viewBox="0 0 24 24" aria-hidden className="absolute right-2 h-4 w-4 text-indigo-400 opacity-40 transition-opacity duration-200 dark:opacity-100" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
      <span
        aria-hidden
        className={`z-10 h-6 w-6 rounded-full bg-white shadow-md ring-1 ring-black/5 transition-transform duration-300 ease-[cubic-bezier(.2,.8,.2,1)] dark:bg-slate-950 ${dark ? "translate-x-8" : "translate-x-0"}`}
      />
    </button>
  );
}
