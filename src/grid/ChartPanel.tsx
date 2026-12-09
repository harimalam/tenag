"use client";

import { useEffect, useRef, useState } from "react";
import { Chart, buildChartData, type ChartType } from "./Chart";
import type { ResolvedGridLocale } from "./locale";

/** Modal that charts a block of values as bar / line / pie. */
export function ChartPanel({ headers, rows, locale, onClose }: {
  headers: string[]; rows: unknown[][]; locale: ResolvedGridLocale; onClose: () => void;
}) {
  const [type, setType] = useState<ChartType>("bar");
  const closeBtn = useRef<HTMLButtonElement>(null);
  const data = buildChartData(headers, rows);

  useEffect(() => {
    closeBtn.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    document.addEventListener("keydown", esc, true);
    return () => document.removeEventListener("keydown", esc, true);
  }, [onClose]);

  return (
    <div className="tenag__modal" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="tenag__modal-card" role="dialog" aria-modal="true" aria-label={locale.chart}>
        <div className="tenag__modal-head">
          <h2>{locale.chart}</h2>
          {(["bar", "line", "pie"] as const).map((t) => (
            <button key={t} type="button" className="tenag__btn" aria-pressed={type === t} onClick={() => setType(t)}>
              {t === "bar" ? locale.chartBar : t === "line" ? locale.chartLine : locale.chartPie}
            </button>
          ))}
          <button ref={closeBtn} type="button" className="tenag__btn" onClick={onClose}>{locale.close}</button>
        </div>
        {data ? <Chart type={type} categories={data.categories} series={data.series} formatNumber={locale.formatNumber} /> : <p>{locale.noChartData}</p>}
      </div>
    </div>
  );
}
