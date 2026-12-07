"use client";

import { useEffect, useState, type RefObject } from "react";

/** Extra pixels rendered beyond the viewport on each side, and how far scrolling must go to re-window. */
export const COL_OVERSCAN = 300;
export const COL_STEP = 150;
/** Used until the viewport is measured, so server HTML already contains a plausible slice. */
const FALLBACK_VIEWPORT = 1024;

/** Visible slice of the CENTER region, in pixels measured from the region's inline start. */
export interface ColWindow { start: number; end: number }

export interface Windowed<T> { items: T[]; leftPad: number; rightPad: number }

/**
 * Pick the items of one row that intersect `[start, end)`. Works for headers, filter cells and body
 * cells alike, including cells that span several columns, because it measures pixels, not indexes.
 */
export function windowByPixels<T>(items: T[], widthOf: (t: T) => number, start: number, end: number): Windowed<T> {
  const n = items.length;
  let x = 0;
  let from = -1;
  let to = n;
  let leftPad = 0;
  let toX = 0;
  for (let i = 0; i < n; i++) {
    const w = widthOf(items[i]!);
    if (from < 0 && x + w > start) { from = i; leftPad = x; }
    if (from >= 0 && x >= end) { to = i; toX = x; break; }
    x += w;
    toX = x;
  }
  if (from < 0) return { items: [], leftPad: x, rightPad: 0 }; // scrolled beyond the end
  let total = x;
  if (to < n) { // continue measuring to get the grand total for the right spacer
    total = toX;
    for (let i = to; i < n; i++) total += widthOf(items[i]!);
  }
  return { items: items.slice(from, to), leftPad, rightPad: Math.max(0, total - toX) };
}

/** Quantised horizontal scroll -> the pixel window to render. Returns undefined when disabled. */
export function useColumnWindow(opts: {
  scrollRef: RefObject<HTMLElement | null>;
  enabled: boolean;
  viewportWidth: number;
  startWidth: number;
}): ColWindow | undefined {
  const { scrollRef, enabled, viewportWidth, startWidth } = opts;
  const [bucket, setBucket] = useState(0);

  useEffect(() => {
    const el = scrollRef.current;
    if (!enabled || !el) return;
    const onScroll = () => {
      const next = Math.floor(Math.abs(el.scrollLeft) / COL_STEP); // abs(): RTL scrollLeft is negative
      setBucket((prev) => (prev === next ? prev : next));
    };
    onScroll();
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [enabled, scrollRef]);

  if (!enabled) return undefined;
  const vw = viewportWidth || FALLBACK_VIEWPORT;
  const base = bucket * COL_STEP - startWidth;
  return { start: base - COL_OVERSCAN, end: base + COL_STEP + vw + COL_OVERSCAN };
}

/** New scrollLeft that brings [x0, x1) (content coordinates) into the area between pinned regions, or null. */
export function scrollLeftToReveal(x0: number, x1: number, scrollLeft: number, viewportWidth: number, startWidth: number, endWidth: number): number | null {
  const visibleStart = scrollLeft + startWidth;
  const visibleEnd = scrollLeft + viewportWidth - endWidth;
  if (x0 < visibleStart) return Math.max(0, x0 - startWidth);
  if (x1 > visibleEnd) return Math.max(0, x1 - viewportWidth + endWidth);
  return null;
}
