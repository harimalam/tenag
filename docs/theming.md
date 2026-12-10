# Theming

All styling is plain CSS in `@layer tenag`, driven by `--tenag-*` variables. There is no CSS-in-JS and no runtime style engine.

## CSS variables

```css
:root {
  --tenag-color-primary: #4f46e5;
  --tenag-row-height: 36px;
  --tenag-radius: 6px;
  --tenag-font-family: "Inter", system-ui, sans-serif;
}
```

| Variable | Controls |
|---|---|
| `--tenag-color-bg`, `-surface`, `-border` | backgrounds and lines |
| `--tenag-color-text`, `-text-muted` | text |
| `--tenag-color-primary`, `-primary-contrast` | selection, focus accents, buttons |
| `--tenag-color-row-hover`, `-row-selected`, `-row-stripe` | row states |
| `--tenag-color-focus`, `-danger`, `-success` | focus ring, errors, positive flashes |
| `--tenag-font-family`, `--tenag-font-size` | typography |
| `--tenag-radius` | corner radius |
| `--tenag-row-height`, `--tenag-header-height`, `--tenag-cell-padding-x` | density |
| `--tenag-anim-duration` | animation speed |
| `--tenag-chart-1` … `--tenag-chart-8` | chart colours |

## ThemeProvider

```tsx
import { ThemeProvider, createTheme, densities } from "tenag-grid/theme";

<ThemeProvider theme={createTheme({ colorPrimary: "#059669", rowHeight: "36px", radius: "4px" })}>
  <DataGrid ... />
</ThemeProvider>

<ThemeProvider theme={densities.compact}>…</ThemeProvider>   // compact | comfortable | spacious
```

`createTheme` maps camelCase token names (`colorBg`, `colorSurface`, `colorBorder`, `colorText`, `colorTextMuted`, `colorPrimary`, `colorPrimaryContrast`, `colorRowHover`, `colorRowSelected`, `colorRowStripe`, `colorFocus`, `fontFamily`, `fontSize`, `radius`, `rowHeight`, `headerHeight`, `cellPaddingX`) to CSS variables. `tenag-grid/theme` is safe in Server Components.

## Dark mode

Add the class `dark` or the attribute `data-theme="dark"` on any ancestor:

```html
<html class="dark">
```

## Tailwind

The styles are in `@layer tenag`. Cascade layers rank by the order in which they are first declared, and unlayered CSS beats every layer:

- **Tailwind v4** puts utilities in `@layer utilities`, declared when you import `tailwindcss`. Declare `tenag` before `utilities` so utilities passed through `className` or `classNames` override the grid without `!important`. Without this line, importing `tenag-grid/styles.css` after Tailwind makes the grid's rules win over your utilities.

  ```css
  /* app/globals.css */
  @layer theme, base, tenag, components, utilities;
  @import "tailwindcss";
  @import "tenag-grid/styles.css";
  ```

- **Tailwind v3** utilities are not in a cascade layer, so they always win.
- Your own unlayered CSS always wins.

Point tokens at your Tailwind theme:

```css
:root { --tenag-color-primary: var(--color-indigo-600); }
```

```tsx
<DataGrid className="rounded-xl shadow-sm" classNames={{ headerCell: "uppercase tracking-wide" }} ... />
```

## Animations

`animate` (default `true`) turns on CSS transitions for sorting, filtering, reordering, row groups opening and columns hiding, resizing or moving. Animations are CSS transitions on a spring curve (`--tenag-spring`, `--tenag-spring-duration`), plus [Motion](https://motion.dev) for rows that a sort pushes out of view. They respect `prefers-reduced-motion`. Set `animate={false}` to disable them.

## Right-to-left

`dir="rtl"` flips resize handles, arrow keys, sticky columns and drag direction.

## Localisation

Every visible string can be replaced:

```tsx
import { defaultLocale } from "tenag-grid";
<DataGrid locale={{ noRows: "Aucune ligne", quickFilter: "Rechercher…", exportCsv: "Exporter en CSV" }} ... />
```

`defaultLocale` lists every key (`GridLocale`), including the screen-reader labels (checkboxes, drag handles, expand buttons, pager, advanced filter fields) and the number editor's error. Keys added after 0.1 are optional in `GridLocale`, so a full translation written for an older version still compiles and the newer keys fall back to English; `ResolvedGridLocale` is the type with every key required. `advOperators` maps advanced-filter operators to names; operators you leave out stay in English. Translations are a great first contribution.

Numbers in totals, group rows, the status bar, the pager and charts go through `locale.formatNumber` (default: `en-US`, up to two decimals). For example, Indian digit grouping:

```tsx
const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
<DataGrid locale={{ formatNumber: (n) => inr.format(n) }} ... />
```

A column's `meta.totalFormat` still wins for its own total.

## Overlays and messages

`loading`, `loadingOverlay`, `emptyOverlay` and `emptyMessage` customise the loading and empty states.
