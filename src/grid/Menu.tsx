"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

export interface MenuItem {
  id: string;
  label: string;
  onSelect: () => void;
  disabled?: boolean;
  /** Makes the item a radio-style choice (role=menuitemradio) shown with a check when true. */
  checked?: boolean;
  /** Draw a divider above this item. */
  separator?: boolean;
}

/** A small accessible menu (role=menu). Positioned with fixed coordinates and kept inside the viewport. */
export function Menu({ x, y, items, label, onClose }: { x: number; y: number; items: MenuItem[]; label: string; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x, y });
  const enabled = items.filter((i) => !i.disabled);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    setPos({ x: Math.max(4, Math.min(x, vw - r.width - 4)), y: Math.max(4, Math.min(y, vh - r.height - 4)) });
  }, [x, y, items.length]);

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[role^="menuitem"]:not([disabled])')?.focus();
    const away = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) onClose(); };
    document.addEventListener("mousedown", away, true);
    window.addEventListener("blur", onClose);
    window.addEventListener("resize", onClose);
    return () => {
      document.removeEventListener("mousedown", away, true);
      window.removeEventListener("blur", onClose);
      window.removeEventListener("resize", onClose);
    };
  }, [onClose]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const nodes = [...(ref.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]:not([disabled])') ?? [])];
    const i = nodes.indexOf(document.activeElement as HTMLElement);
    const go = (n: number) => { e.preventDefault(); nodes[(n + nodes.length) % nodes.length]?.focus(); };
    switch (e.key) {
      case "ArrowDown": return go(i + 1);
      case "ArrowUp": return go(i - 1);
      case "Home": return go(0);
      case "End": return go(nodes.length - 1);
      case "Escape": e.preventDefault(); e.stopPropagation(); return onClose();
      case "Tab": e.preventDefault(); return onClose();
    }
  };

  if (enabled.length === 0 && items.length === 0) return null;
  return (
    <div ref={ref} className="tenag__ctx" role="menu" aria-label={label} style={{ left: pos.x, top: pos.y }} onKeyDown={onKeyDown}>
      {items.map((it) => (
        <div key={it.id} role="none">
          {it.separator && <div className="tenag__ctx-sep" role="separator" />}
          <button
            type="button"
            role={it.checked === undefined ? "menuitem" : "menuitemradio"}
            aria-checked={it.checked}
            className="tenag__ctx-item"
            disabled={it.disabled}
            onClick={() => { onClose(); it.onSelect(); }}
          >
            {it.checked !== undefined && <span className="tenag__ctx-check" aria-hidden>{it.checked ? "✓" : ""}</span>}
            {it.label}
          </button>
        </div>
      ))}
    </div>
  );
}
