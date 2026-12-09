"use client";

import { useId } from "react";
import { defaultLocale } from "./locale";

export type ChartType = "bar" | "line" | "pie";
export interface ChartSeries { name: string; values: number[] }

const PALETTE = ["#4f46e5", "#059669", "#d97706", "#dc2626", "#0891b2", "#7c3aed", "#db2777", "#65a30d"];
const color = (i: number) => `var(--tenag-chart-${(i % 8) + 1}, ${PALETTE[i % 8]})`;

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

/** Dependency-free SVG chart: bar, line or pie. Themeable with --tenag-chart-1..8. */
export function Chart({ type, categories, series, width = 560, height = 300, title, formatNumber = defaultLocale.formatNumber }: {
  type: ChartType; categories: string[]; series: ChartSeries[]; width?: number; height?: number; title?: string;
  /** Formats values on the axis and in tooltips. Default: `defaultLocale.formatNumber`. */
  formatNumber?: (value: number) => string;
}) {
  const id = useId();
  const label = title ?? `${type} chart of ${series.map((s) => s.name).join(", ")}`;
  const legend = (
    <div className="tenag__legend">
      {(type === "pie" ? categories : series.map((s) => s.name)).map((n, i) => (
        <span key={i}><i style={{ background: color(i) }} />{n}</span>
      ))}
    </div>
  );

  if (type === "pie") {
    const values = (series[0]?.values ?? []).map((v) => Math.max(0, v));
    const total = values.reduce((a, b) => a + b, 0) || 1;
    const r = Math.min(width, height) / 2 - 10;
    const cx = width / 2, cy = height / 2;
    let angle = -Math.PI / 2;
    return (
      <figure className="tenag__chart">
        <svg role="img" aria-labelledby={`${id}-t`} viewBox={`0 0 ${width} ${height}`} width="100%">
          <title id={`${id}-t`}>{label}</title>
          {values.map((v, i) => {
            const a = (v / total) * Math.PI * 2;
            const x0 = cx + r * Math.cos(angle), y0 = cy + r * Math.sin(angle);
            angle += a;
            const x1 = cx + r * Math.cos(angle), y1 = cy + r * Math.sin(angle);
            const d = values.length === 1 || a >= Math.PI * 2 - 1e-9
              ? `M${cx - r},${cy}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0`
              : `M${cx},${cy}L${x0},${y0}A${r},${r} 0 ${a > Math.PI ? 1 : 0},1 ${x1},${y1}Z`;
            return <path key={i} d={d} fill={color(i)} stroke="var(--tenag-color-bg, #fff)" strokeWidth="1"><title>{`${categories[i]}: ${formatNumber(v)} (${Math.round((v / total) * 100)}%)`}</title></path>;
          })}
        </svg>
        {legend}
      </figure>
    );
  }

  const m = { l: 48, r: 12, t: 12, b: 34 };
  const iw = width - m.l - m.r, ih = height - m.t - m.b;
  const max = niceMax(Math.max(0, ...series.flatMap((s) => s.values)));
  const min = Math.min(0, ...series.flatMap((s) => s.values));
  const span = max - min || 1;
  const y = (v: number) => m.t + ih - ((v - min) / span) * ih;
  const n = Math.max(1, categories.length);
  const band = iw / n;
  const ticks = Array.from({ length: 5 }, (_, i) => min + (span * i) / 4);

  return (
    <figure className="tenag__chart">
      <svg role="img" aria-labelledby={`${id}-t`} viewBox={`0 0 ${width} ${height}`} width="100%">
        <title id={`${id}-t`}>{label}</title>
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={m.l} x2={width - m.r} y1={y(t)} y2={y(t)} stroke="var(--tenag-color-border, #e5e7eb)" />
            <text x={m.l - 6} y={y(t) + 4} textAnchor="end" fontSize="10" fill="var(--tenag-color-text-muted, #6b7280)">{formatNumber(t)}</text>
          </g>
        ))}
        {categories.map((c, i) => (
          <text key={i} x={m.l + band * i + band / 2} y={height - 12} textAnchor="middle" fontSize="10" fill="var(--tenag-color-text-muted, #6b7280)">{c.length > 12 ? `${c.slice(0, 11)}…` : c}</text>
        ))}
        {type === "bar"
          ? series.map((s, si) => {
              const bw = (band * 0.8) / series.length;
              return s.values.map((v, i) => (
                <rect key={`${si}-${i}`} x={m.l + band * i + band * 0.1 + bw * si} y={Math.min(y(v), y(0))} width={Math.max(1, bw - 1)} height={Math.abs(y(v) - y(0))} fill={color(si)}>
                  <title>{`${s.name} · ${categories[i]}: ${formatNumber(v)}`}</title>
                </rect>
              ));
            })
          : series.map((s, si) => (
              <g key={si}>
                <polyline fill="none" stroke={color(si)} strokeWidth="2" points={s.values.map((v, i) => `${m.l + band * i + band / 2},${y(v)}`).join(" ")} />
                {s.values.map((v, i) => (
                  <circle key={i} cx={m.l + band * i + band / 2} cy={y(v)} r="3" fill={color(si)}><title>{`${s.name} · ${categories[i]}: ${formatNumber(v)}`}</title></circle>
                ))}
              </g>
            ))}
      </svg>
      {legend}
    </figure>
  );
}

export interface ChartData { categories: string[]; series: ChartSeries[] }

/**
 * Turn a block of cells into chart data: the first non-numeric column gives the categories (or 1..n),
 * every numeric column becomes a series. Cap rows so a huge selection stays readable.
 */
export function buildChartData(headers: string[], rows: unknown[][], maxRows = 50): ChartData | null {
  const body = rows.slice(0, maxRows);
  if (body.length === 0 || headers.length === 0) return null;
  const isNum = (c: number) => body.every((r) => r[c] === null || r[c] === undefined || r[c] === "" || (typeof r[c] === "number" || (typeof r[c] === "string" && r[c] !== "" && !Number.isNaN(Number(r[c])))));
  const numeric = headers.map((_, c) => isNum(c) && body.some((r) => r[c] !== null && r[c] !== undefined && r[c] !== ""));
  const catCol = numeric.findIndex((n) => !n);
  const seriesCols = numeric.map((n, c) => (n ? c : -1)).filter((c) => c >= 0);
  if (seriesCols.length === 0) return null;
  return {
    categories: body.map((r, i) => (catCol >= 0 ? String(r[catCol] ?? "") : String(i + 1))),
    series: seriesCols.map((c) => ({ name: headers[c]!, values: body.map((r) => Number(r[c]) || 0) })),
  };
}
