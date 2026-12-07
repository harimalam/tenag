"use client";

import { useEffect, useState, type RefObject } from "react";

export interface Size { width: number; height: number }

/** Observes an element's content box (clientWidth/clientHeight, so scrollbars are excluded). */
export function useElementSize<E extends HTMLElement>(ref: RefObject<E | null>): Size {
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      const next = { width: el.clientWidth, height: el.clientHeight };
      setSize((prev) => (prev.width === next.width && prev.height === next.height ? prev : next));
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}
