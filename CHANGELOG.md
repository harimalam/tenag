# Changelog

All notable changes to `tenag-grid`. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow [Semantic Versioning](https://semver.org/) (while on 0.x, a minor release may change behaviour).

## 0.4.2 - 2026-12-10

### Fixed

- **Row checkboxes were squeezed narrower than the header one** (0.4.1 limited a cell's content to the width left inside its padding). Built-in columns (selection, row actions) are no longer wrapped, and checkboxes keep their 18px size.

## 0.4.1 - 2026-12-10

### Fixed

- **The header divider after a pinned column was missing** (the column's header cell is the last child of its pinned region, so the "not last" rule hid it). Dividers now appear after every column except the last of the row.
- **Long cell text is cut with "…"** instead of being clipped with no marker (a flex cell cannot draw an ellipsis on text that is its direct child; cell content now sits in a block wrapper).

## 0.4.0 - 2026-12-10

### Added

- **`rowActionsColumn()`**: a ready-made "…" actions column (accessible menu per row, not sortable/filterable/movable/exported).
- **`ariaLabel` / `ariaLabelledBy`** props to name the grid for screen readers.
- **Guide for list pages** (`docs/list-pages.md`).
- **Cell content is centred on the row's middle line** even for custom renderers (status pills, icon buttons): children no longer get stray margins or a tall line box.
- **Richer motion, with [Motion](https://motion.dev).** `motion` is now a dependency (about +30 kB gzipped in a bundle that uses nothing else from it). Rows that a sort or filter pushes out of the viewport slide away in the direction they went while fading, with a spring, instead of vanishing; rows that arrive rise in with a small stagger. Row moves, drop settles and rises use a spring curve with a slight overshoot (`--tenag-spring`, `--tenag-spring-duration`, default 450ms; `--tenag-row-move-duration` still overrides). Off with `animate={false}` and `prefers-reduced-motion`.

## 0.3.0 - 2026-12-10

### Behaviour changes

- **New look.** Defaults are larger: 44px rows (was 40), 48px header, 14px text, 16px cell padding and rounder corners. Borders are the text colour at low opacity, so they follow dark mode and custom themes. Set `rowHeight` or the `--tenag-*` tokens to keep the old size.
- **Filter row.** Each filter has an operator button (contains, starts with, greater than, between, before, ...). The placeholders (`Filter…`, `>10, 5-20`) are gone, so `locale.filterPlaceholder` and `locale.numberPlaceholder` are no longer used. A filter value is a string for the default operator, as before, or `{ op, value, value2? }` for any other (`ColumnFilterValue`); with `serverSide`, map both.
- **Filter popup with two conditions.** The funnel button now sits beside the input box (not inside it) and opens a popup with an operator dropdown, the value and an optional second condition joined by AND / OR (plus Reset), like AG Grid's column filter. `ColumnFilterValue` gains optional `join` and `second`; new locale keys `filterAnd`, `filterOr`, `filterReset`, `filterSecond`. With `serverSide`, map the new fields.
- Operator names in the advanced filter are words (`equals`, `greater than`) instead of symbols (`=`, `>`).
- `filterable` alone no longer renders an empty toolbar strip above the header, and the grid no longer draws a focus outline around its whole border; the focused cell has a thin ring.
- **Columns can be dragged to reorder by default**, like AG Grid (`reorderableColumns` now defaults to `true`). Pass `reorderableColumns={false}` to keep the old behaviour, or `meta: { movable: false }` to lock a single column. Grids with column groups are unchanged. While dragging, a small ghost label follows the pointer; the real column stays dimmed in the slot it would drop into, its neighbours (and the filter row) slide out of the way, and dropping just commits it.
- Sortable column headers no longer change background on hover (the pointer cursor stays).
- The sort indicator is an arrow that rotates instead of a text triangle.
- Sorting and filtering animate like a spreadsheet: rows already on screen slide to their new place, and rows that come into view because of the change rise in from 24px below with a fade (320ms, was a 180ms slide only). Off with `animate={false}` and `prefers-reduced-motion`.

### Added

- `filterOperators` prop (default `true`): `false` gives plain filter inputs without the operator button and popup. The filter row is also no longer drawn when no column can filter (`enableColumnFilter: false` on every column).
- Date fields (filter row, filter popup, advanced filter, the `date` cell editor) are text boxes that always show and accept **dd/mm/yyyy** (slashes are added as you type) instead of the browser's locale-dependent date input. A calendar button next to each box opens the browser's date picker (label: `locale.pickDate`). Values are still stored as ISO `yyyy-mm-dd`; an incomplete or impossible date does not filter, and the editor shows `locale.invalidDate`.
- `cellFocus` prop: `"always"` (default), `"keyboard"` (the box around the clicked cell only while navigating with the keyboard) or `"none"`. For read-only tables where the box is noise.
- Operator menu in the filter row; `ColumnFilterValue` and `AdvOp` types.
- Resizing changes only the column you drag. Before, other flex columns re-spread the difference, so several columns moved at once; now the rest keep their widths and the grid scrolls sideways or leaves room at the end.
- Double-click a column's resize handle to auto-fit it. The handle is now the column divider, which lights up on hover and while dragging.
- Custom checkboxes with a check animation and an indeterminate state.
- Menus, panels and dialogs fade in (not with `prefers-reduced-motion`).
- `locale.filterOperator`.
- `--tenag-color-scheme` token (light/dark): native controls inside the grid, such as the date picker icon, follow the theme without changing the host page.

### Fixed

- Toolbar buttons ("Export CSV") no longer wrap onto two lines.
- Clicking outside the grid (or tabbing out) now removes the focused-cell highlight and any selected range; before, the highlight stayed until you clicked another cell.
- Row-slide transitions were overridden by a nested cascade layer once a row had its own `transition`; the motion rules now live in the main layer.

## 0.2.0 - 2026-12-09

### Behaviour changes

- CSV and clipboard dates are written as `2024-01-02` (or `2024-01-02 09:30:00` with a time of day) in the viewer's local time instead of an ISO UTC timestamp. A `Date` at exactly UTC midnight is read as a date-only value and keeps its calendar day in every time zone.
- Excel date-times keep their time of day (number format 22) instead of showing only the date.
- Numbers in group rows, the pager, totals, the status bar and charts all use `locale.formatNumber` (default `en-US`, up to 2 decimals): group rows show `1,234.5` instead of `1234.50`, and the pager total no longer follows the browser locale.
- Pasted text the column's editor would refuse is skipped without an edit: numbers must be finite decimals, dates ISO `YYYY-MM-DD` days (a time after the day is dropped), checkbox text true/yes/1 or false/no/0, select text one of the options, and `validate` must accept the value.
- Delete sets `false` in checkbox cells and `null` in date cells (was `""`), and leaves the cell unchanged when `validate` rejects the empty value.
- `aria-rowindex` and `aria-rowcount` number every row of the grid once: header rows, the filter row, pinned rows, all pages (or the server `rowCount`), detail panels on the page and total rows.
- Turning `selection` off clears the selected rows; switching to `"single"` keeps at most one.

### Added

- `applyCellEdit(row, edit)` and `CellEditEvent.field` (the column's `accessorKey`), to write an edit where the column reads it, including nested paths.
- `useOptimisticCellEdit`: `applyEdit` option for `accessorFn` columns; `updateCachedRow()` in `tenag-grid/query`.
- `locale.formatNumber`, and new optional locale keys for screen-reader labels, the number editor's error and advanced-filter fields and operators (`advOperators`). `ResolvedGridLocale` is the locale type with every key required.
- Editor errors are announced to screen readers.

### Fixed

- Date filter, advanced filter, date editor and exports used the UTC day, so dates at local midnight moved a day east of UTC.
- `useOptimisticCellEdit` wrote nested fields to the column id (`address_city`) instead of the path, and a failed save rolled back the whole cache; now only the failed cell is restored. It warns once per column without an `accessorKey` instead of on every edit.
- `useGridBlockQuery` could keep skeleton rows when cached blocks had the same load time.
- The checkbox and row-drag columns stayed unpinned when `selection` or `rowDrag` was enabled after mount, or when `columnPinning` was controlled.
- Excel sheet names with `: \ / ? * [ ]` produced files Excel had to repair; cell DOM ids could collide.
- `statusBar.rowCount` was ignored.
- `parseState` let invalid stored entries through to the table.
- Docs: the Tailwind v4 layer order is `@layer theme, base, tenag, components, utilities;`.

## 0.1.1 and earlier

See the [releases on GitHub](https://github.com/harimalam/tenag/releases).
