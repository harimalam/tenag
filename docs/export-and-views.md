# Export and views

## CSV

```tsx
<DataGrid csvExport ... />                         // toolbar button
<DataGrid csvExport={{ fileName: "orders.csv", onlySelected: true }} ... />
const csv = ref.current.getCsv();                  // string
ref.current.exportCsv();                           // download
```

Exports the filtered and sorted rows. Options:

| Option | Default | Meaning |
|---|---|---|
| `fileName` | | download name |
| `columns` | visible columns | column ids to include |
| `onlySelected` | false | only selected rows |
| `includeHeaders` | true | header row |
| `separator` | `,` | field separator |
| `sanitizeFormulas` | true | prefix `'` to text starting with `= + - @` so spreadsheets do not run it |

A UTF-8 byte-order mark is written so Excel reads accents correctly. Group rows and full-width rows are skipped; tree rows are flattened. `Date` values are written in the viewer's local time, as the cells show them: `2024-01-02`, or `2024-01-02 09:30:00` when they have a time of day. A `Date` at exactly UTC midnight (what `new Date("2024-01-02")` and ISO dates from most servers produce) is read as a date-only value and keeps its calendar day in every time zone; the date filter and advanced filter read it the same way.

## Excel (.xlsx)

```tsx
<DataGrid excelExport ... />
const bytes = ref.current.getXlsx({ sheetName: "Orders" }); // Uint8Array
ref.current.exportXlsx();
```

A real `.xlsx` written by a small built-in writer with no dependency: numbers stay numbers, dates become Excel dates (local wall-clock time, date-and-time format when they have a time of day), headers are bold. Sheet names are made valid for Excel (characters such as `/ : [ ]` become `_`, at most 31 characters). `buildXlsx` is exported for custom use.

## Saved views

```tsx
<DataGrid views />                                   // toolbar "Views" menu
<DataGrid views={{ storageKey: "orders-views" }} />
```

Users save the current sort, filters, column order, widths, pinning and visibility under a name and re-apply it later; views are stored in `localStorage`. `useGridViews()` gives you the same store for custom UI.

## State persistence

```tsx
const persist = useGridStatePersistence("orders-grid");   // { initialState, onStateChange, reset }
<DataGrid {...persist} ... />
```

Saves state (debounced) and restores it after mount, so server and client render the same first HTML. `serializeState` and `parseState` are exported for custom storage.

## Controlling state yourself

`state` plus `onStateChange` control any slices (`sorting`, `columnFilters`, `columnPinning`, `columnSizing`, `columnVisibility`, `columnOrder`, `rowSelection`, `rowPinning`, `globalFilter`, `pagination`, `grouping`, `expanded`, `advancedFilter`); slices you leave out stay internal. `initialState` applies defaults without locking slices. `api.getState()`, `setState()` and `resetState()` work imperatively.

## Printing

`printLayout` renders every row without virtualization and with automatic height, so the whole grid prints.
