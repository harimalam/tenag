# Changelog

All notable changes to `tenag-grid`. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow [Semantic Versioning](https://semver.org/) (while on 0.x, a minor release may change behaviour).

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
