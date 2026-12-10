import { animate } from "motion";

const started = new WeakSet<Element>();

const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A row that a sort or filter pushed out of the viewport leaves in the direction it went, springing away while it fades,
 * instead of vanishing. `from` is its translateY at the moment it left, `dy` how far to travel. Runs once per element.
 */
export function slideOut(el: HTMLElement | null, from: number, dy: number) {
  if (!el || started.has(el) || reduced()) return;
  started.add(el);
  animate(
    el,
    { transform: [`translateY(${from}px)`, `translateY(${from + dy}px)`], opacity: [1, 0] },
    { type: "spring", visualDuration: 0.42, bounce: 0.14 },
  );
}
