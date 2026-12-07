import { configure } from "@testing-library/react";

// debounced inputs + virtualizer make some async assertions slow on a busy machine
configure({ asyncUtilTimeout: 4000 });

// jsdom has no layout: give elements a size so the virtualizer renders rows.
for (const [prop, value] of [["clientHeight", 400], ["clientWidth", 800], ["offsetHeight", 400], ["offsetWidth", 800]] as const) {
  Object.defineProperty(HTMLElement.prototype, prop, { configurable: true, get: () => value });
}
