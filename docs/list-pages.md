# Building a list page with tenAG

A guide for the common "title, search, filters, table, pager" page (a tests list, orders, users, invoices). The grid already contains the search box, the column picker, the pager and the row-actions menu, so most pages need **no custom toolbar or footer code**. Using the built-in pieces gives you correct keyboard support, screen-reader labels, dark mode and consistent alignment for free.

## 1. The shortest version that looks right

```tsx
import { DataGrid, rowActionsColumn, type GridColumnDef } from "tenag-grid";
import "tenag-grid/styles.css";

type Test = { id: string; name: string; status: "Published" | "Archived"; version: string; sections: number; minutes: number | null; updatedAt: string };

const columns: GridColumnDef<Test>[] = [
  { accessorKey: "name", header: "Test", meta: { flex: 3, minWidth: 220 } },
  { accessorKey: "status", header: "Status", size: 140, cell: ({ getValue }) => <StatusPill value={getValue<Test["status"]>()} /> },
  { accessorKey: "version", header: "Version", size: 110 },
  { accessorKey: "sections", header: "Sections", size: 110, meta: { filterType: "number" } },
  { accessorKey: "minutes", header: "Time", size: 120, cell: ({ getValue }) => (getValue() ? `${getValue()} min` : "No limit") },
  { accessorKey: "updatedAt", header: "Updated", size: 180, meta: { filterType: "date" } },
  rowActionsColumn<Test>({
    items: (t) => [
      { id: "edit", label: "Edit", onSelect: () => edit(t) },
      { id: "archive", label: "Archive", onSelect: () => archive(t), separator: true, disabled: t.status === "Archived" },
    ],
  }),
];

<DataGrid
  data={tests}
  columns={columns}
  getRowId={(t) => t.id}          // always give a stable id
  ariaLabel="Tests"               // the grid's accessible name
  height={640}                    // a number or "100%" inside a sized parent
  quickFilter                     // the search box
  columnChooser                   // the "Columns" button
  pagination={{ pageSize: 25, pageSizes: [10, 25, 50] }}
  cellFocus="keyboard"            // no Excel-style box when clicking in a read-only list
  loading={isLoading}
  emptyMessage="No tests match your search"
/>
```

`meta.flex` shares the leftover width between columns by weight, so the table fills its card at any screen size; columns without it keep their `size`.

## 1b. Make it look like the demo

Our demo grid looks polished because of eight small choices, none of them special. Copy them.

1. **Roomier rows.** `rowHeight={52}` for rows with two lines of text or an avatar, `44` (the default) for plain text. Cramped rows are the biggest difference.
2. **Columns fill the card.** Give every column `meta: { flex, minWidth }` (for example name `flex: 2`, others `flex: 1`) instead of fixed pixel widths. The table then fits any screen without an empty strip on the right.
3. **Rich first column.** An avatar or icon plus a bold name over a smaller muted line (email, id, description) reads far better than a plain text column.
4. **Status as a pill with a dot**, using a tinted background of the same hue (about 15% opacity) and darker text, not a solid block of colour.
5. **Numbers and dates formatted.** `Intl.NumberFormat` for money, `tabular-nums` so digits line up, and a short date such as `7 Dec 2026`. Keep the raw value in the data (see section 4).
6. **Quiet chrome.** Do not add your own borders, shadows or header colours around the grid. Set `--tenag-color-primary` to your brand colour and leave the rest to the theme.
7. **Pin the identity column** with `pinnedStart={["name"]}` when the table scrolls sideways.
8. **Use the built-in toolbar** (`quickFilter`, `columnChooser`, `statusBar`, `pagination`) so spacing and focus styles match.

The core of it:

```tsx
const columns: GridColumnDef<Test>[] = [
  {
    accessorKey: "name", header: "Test", meta: { flex: 2, minWidth: 240 },
    cell: ({ row }) => (
      <span className="two-line">
        <b>{row.original.name}</b>
        <small>{row.original.owner}</small>
      </span>
    ),
  },
  {
    accessorKey: "status", header: "Status", size: 140, meta: { flex: 0.9, minWidth: 120, filterType: "set" },
    cell: ({ getValue }) => {
      const v = getValue<string>();
      return <span className={`pill pill--${v.toLowerCase()}`}><i />{v}</span>;
    },
  },
  { accessorKey: "minutes", header: "Time", size: 120, meta: { flex: 0.8, minWidth: 100, filterType: "number" }, cell: ({ getValue }) => <span className="num">{getValue<number | null>() ?? "No limit"}</span> },
];
```

```css
.my-page { --tenag-color-primary: #1b6ef3; }
.two-line { display: flex; flex-direction: column; line-height: 1.25; min-width: 0; }
.two-line small { opacity: .6; font-size: 12px; overflow: hidden; text-overflow: ellipsis; }
.pill { display: inline-flex; align-items: center; gap: 6px; padding: 2px 10px; border-radius: 999px; font-size: 12px; font-weight: 500; }
.pill i { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.pill--published { background: rgb(16 185 129 / .15); color: #047857; }
.pill--archived { background: rgb(217 119 6 / .15); color: #b45309; }
.num { font-variant-numeric: tabular-nums; }
```

```tsx
<DataGrid data={tests} columns={columns} getRowId={(t) => t.id} ariaLabel="Tests" height={640} rowHeight={52}
  quickFilter columnChooser statusBar pagination={{ pageSize: 25, pageSizes: [10, 25, 50] }} cellFocus="keyboard" />
```

## 2. What to use instead of custom code

| You are building yourself | Use this instead |
|---|---|
| A search input above the grid | `quickFilter` |
| A "Columns" show/hide button | `columnChooser` |
| "Showing 1–24 of 24", "Rows 25", "Page 1 of 1" | `pagination={{ pageSize, pageSizes }}`, plus `statusBar` for counts and selection |
| An "Any status" dropdown | Keep it if it drives your API. Otherwise a column filter with `meta: { filterType: "set" }`, or `externalFilter={(row) => ...}` fed from your own `<select>` |
| A "…" button per row and its menu | `rowActionsColumn()` |
| A custom empty or loading state | `loading` and `emptyMessage` |
| Click a row to open it | `onRowClick={(row) => ...}` |

The per-column filter row is **opt-in** (`filterable`). For a simple list, leave it off and rely on `quickFilter` plus one or two toolbar filters. If you turn it on, exclude columns that should not filter with `enableColumnFilter: false`.

## 3. Cell renderers: keep them small and let the grid align them

Cells are vertically centred automatically, including custom content. To keep that working:

- Return **one element** (a pill, a link, a button). Do not wrap content in a `div` with its own height or `margin-top`.
- Do not set `line-height` taller than the row, and do not use `vertical-align` or `position: relative; top: 2px` to nudge things.
- For icon plus text, use `display: inline-flex; align-items: center; gap: 6px` on your element.
- Do not put a full `<button>` with default browser margins in a cell. Use `rowActionsColumn()` for the "…" menu, or reset margins (`margin: 0`).
- Never render a wide element without `min-width: 0` / `overflow: hidden`; the cell clips overflow with an ellipsis on plain text.

A status pill that behaves well:

```tsx
const StatusPill = ({ value }: { value: string }) => (
  <span className={`pill pill--${value.toLowerCase()}`}>{value}</span>
);
// .pill { display: inline-flex; align-items: center; gap: 6px; padding: 2px 10px; border-radius: 999px; font-size: 12px; }
```

## 4. Dates and numbers

- Dates are shown and typed as **dd/mm/yyyy**; keep the raw value as an ISO string (`2026-12-07`) or a `Date`. For a column that shows date and time (like "Updated"), format it in the cell with `cell: ({ getValue }) => ...`.
- Numbers: set `meta: { filterType: "number" }` so the filter offers equals, greater than, between and so on.
- Do not store numbers as strings ("15 min"). Store `15` and format in the cell, otherwise sorting and filtering are alphabetical.

## 5. Look and feel

Match your brand with CSS variables on the grid's parent (no need to override class names):

```css
.my-page {
  --tenag-color-primary: #1b6ef3;
  --tenag-font-family: "Inter", system-ui, sans-serif;
  --tenag-row-height: 44px;
  --tenag-header-height: 48px;
  --tenag-radius: 10px;
}
```

- Dark mode: add `class="dark"` or `data-theme="dark"` on any ancestor.
- Put the grid in your card **without extra borders**; the grid draws its own. A second border around it looks heavy.
- Give the grid a height (`height={640}` or `"100%"` in a flex parent with `min-height: 0`). Without a height it cannot virtualize and a long list will push the page.

## 6. Motion

Sort, filter, column drag and row changes animate by default, using a spring curve. Rows that a sort pushes out of view slide away instead of vanishing. Tune or disable:

```css
.my-page { --tenag-spring-duration: 350ms; }   /* faster */
```
```tsx
<DataGrid animate={false} />                    /* off; also off automatically for prefers-reduced-motion */
```

## 7. Performance checklist

- `getRowId` always set, and `data`/`columns` **memoized** (`useMemo`) so they keep the same identity between renders.
- Define `columns` outside the component, or in `useMemo`; do not recreate them every render.
- For thousands of rows use client mode as is (the grid virtualizes rows and wide column sets). For very large or remote data use `serverSide` with `rowCount`, and let your API sort, filter and page.
- Keep cell renderers cheap; avoid fetching or heavy computation inside them.

## 8. Accessibility checklist

- Give the grid a name: `ariaLabel="Tests"` (or `ariaLabelledBy` with the id of your page title). Available from 0.4.0.
- Icon-only buttons need a label (`rowActionsColumn({ label: (t) => \`Actions for ${t.name}\` })`).
- Do not rely on colour alone for status; keep the text in the pill.

## 9. Common mistakes

| Symptom | Cause and fix |
|---|---|
| "…" or pills sit lower than the text | Custom wrappers with margins/line-height (section 3), or an old version. Upgrade to 0.4.0 and use `rowActionsColumn()` |
| Table pushes the page / never scrolls | No `height` on the grid |
| Sorting a "Time" column is wrong ("10 min" before "5 min") | Storing text; store numbers and format in the cell |
| Filters do nothing on a date column | Missing `meta: { filterType: "date" }` or the value is a non-ISO string |
| Selection or scroll resets on every update | Unstable `getRowId`, or `data`/`columns` recreated each render |
| Grid looks unstyled | `import "tenag-grid/styles.css"` is missing |
| A custom toolbar and the built-in one both show | Remove `quickFilter` / `columnChooser` if you keep your own |

## 10. Upgrading

Update to the latest version (`npm install tenag-grid@latest`). 0.4.0 adds `rowActionsColumn()`, vertical centring of custom cell content and richer motion. The full list of changes is in the [changelog](../CHANGELOG.md).
