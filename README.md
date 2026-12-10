<div align="center">

# 🧮 tenAG

**A free, themeable, high-performance data grid for React and Next.js.**
npm package: `tenag-grid`.
AG Grid-class features. MIT licensed. No license keys, no watermarks.

<a href="https://harimalam.github.io/tenag/"><img alt="Try the live demo" src="https://img.shields.io/badge/%E2%96%B6%20%20TRY%20THE%20LIVE%20DEMO-7c3aed?style=for-the-badge&logo=githubpages&logoColor=white" height="44"></a>

<sub>100,000 rows in your browser: sort, filter, edit, export to Excel. No install.</sub>

[![npm version](https://img.shields.io/npm/v/tenag-grid?color=2563eb&logo=npm)](https://www.npmjs.com/package/tenag-grid)
[![CI](https://github.com/harimalam/tenag/actions/workflows/ci.yml/badge.svg)](https://github.com/harimalam/tenag/actions/workflows/ci.yml)
[![license: MIT](https://img.shields.io/badge/license-MIT-16a34a)](LICENSE)
[![TypeScript](https://img.shields.io/badge/types-included-3178c6?logo=typescript&logoColor=white)](docs/api-reference.md)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-f97316)](CONTRIBUTING.md)

[**▶ Live demo**](https://harimalam.github.io/tenag/) · [Getting started](docs/getting-started.md) · [Documentation](docs/README.md) · [Recipes](docs/recipes.md) · [Contributing](CONTRIBUTING.md)

</div>

<div align="center">

<a href="https://harimalam.github.io/tenag/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/harimalam/tenag/main/docs/images/demo-dark.png">
    <img alt="tenAG data grid with 100,000 rows, custom cells, filters and Excel export, in light and dark themes" src="https://raw.githubusercontent.com/harimalam/tenag/main/docs/images/demo-light.png" width="860">
  </picture>
</a>

*100,000 rows, custom cell renderers, filters with operators, Excel export. The same grid in light and dark. **[Click to try it live →](https://harimalam.github.io/tenag/)***

</div>

---

## ✨ Why tenAG

Data grids with grouping, pivoting, Excel export and server-side rows are usually paid products. **tenAG** brings that
feature set to an MIT package built on the best open-source pieces:
[TanStack Table v9](https://tanstack.com/table), [TanStack Virtual](https://tanstack.com/virtual) and
[TanStack Query](https://tanstack.com/query).

- 🆓 **Free forever**: MIT, no license key, no "enterprise" tier.
- ⚡ **Fast**: row and column virtualization, 100k+ rows, fixed-height fast path.
- 🎨 **Themeable**: plain CSS variables in `@layer tenag`, works with or without Tailwind, dark mode and RTL built in.
- ♿ **Accessible**: ARIA grid roles, full keyboard navigation, axe-tested.
- 🧩 **Next.js ready**: App Router, SSR-safe, ships `"use client"` boundaries and typed props.
- 🔌 **Server-friendly**: TanStack Query hooks for paging, infinite scroll and block-based row loading.

## 📦 Install

📦 npm package: **[npmjs.com/package/tenag-grid](https://www.npmjs.com/package/tenag-grid)**

```bash
npm install tenag-grid
# or
pnpm add tenag-grid
# or
yarn add tenag-grid
# or
bun add tenag-grid
```

If you use the server-data hooks from `tenag-grid/query`, also install TanStack Query:

```bash
npm install @tanstack/react-query
```

Requires React 18.3+ or 19.

```css
/* globals.css: works with or without Tailwind */
@import "tenag-grid/styles.css";
```

## 🚀 Quick start

```tsx
"use client";
import { DataGrid, type GridColumnDef } from "tenag-grid";

type Person = { id: string; name: string; age: number };

const columns: GridColumnDef<Person>[] = [
  { accessorKey: "name", header: "Name", size: 200, meta: { editable: true } },
  { accessorKey: "age", header: "Age", size: 90, meta: { filterType: "number" } },
];

export function People({ people }: { people: Person[] }) {
  return (
    <DataGrid
      data={people}
      columns={columns}
      getRowId={(p) => p.id}
      height={480}
      filterable
      quickFilter
      selection="multiple"
    />
  );
}
```

> `height` gives the grid its scroll area and `getRowId` gives every row a stable identity. Always set both.

## 🧰 Features

| | Feature | Details |
|---|---|---|
| 📊 | **Sorting, filtering, paging** | multi-sort, filter row with operators (text, number, date, boolean, set), quick filter, nested AND/OR advanced filter, client or server pagination |
| 🧱 | **Columns** | resize, reorder by drag, pin left/right, hide, auto-size, flex widths, column groups, column and row spanning, column virtualization |
| 📜 | **Rows** | virtualization, selection (single/multiple), pinned rows, row drag, auto row height, full-width rows, tree data, master/detail |
| ✏️ | **Editing** | inline editors (text, number, date, select, checkbox, long text), validation, undo/redo, you own the data |
| 📋 | **Spreadsheet feel** | range selection, copy/paste (TSV), fill handle, Shift+arrows, context menu |
| 🧮 | **Analytics** | row grouping with aggregation, group panel, pivot tables, integrated bar/line/pie charts |
| 🧾 | **ERP essentials** | pinned totals footer (filtered, page, selected scopes), status bar, server-supplied totals |
| 📤 | **Export & views** | CSV, real `.xlsx` (zero dependencies), saved views, state persistence, print layout |
| 🌐 | **Server data** | `useGridQuery`, `useGridInfiniteQuery`, `useGridBlockQuery` (100k+ rows with skeletons), optimistic edits, row transactions |
| 🎭 | **Polish** | Spring-eased animations (CSS plus [Motion](https://motion.dev)), `prefers-reduced-motion`, dark mode, RTL, i18n of every string |

See the [feature guide](docs/README.md) for each area in detail.

## 📚 Documentation

| Guide | What you'll learn |
|---|---|
| [Getting started](docs/getting-started.md) | install, Next.js setup, your first grid |
| [Columns](docs/columns.md) | column definitions, `meta` options, pinning, flex, spanning, groups |
| [Rows](docs/rows.md) | selection, pinning, drag, tree, master/detail, full-width rows |
| [Filtering and sorting](docs/filtering.md) | filter types, quick filter, advanced filter |
| [Editing and clipboard](docs/editing.md) | editors, validation, undo/redo, ranges, fill |
| [Server data](docs/server-data.md) | paging, infinite scroll, block loading, optimistic edits |
| [Grouping, pivot and charts](docs/analytics.md) | aggregation, group panel, pivot, charts, totals |
| [Export and views](docs/export-and-views.md) | CSV, Excel, saved views, state persistence |
| [Theming](docs/theming.md) | CSS variables, dark mode, Tailwind, density, RTL, i18n |
| [API reference](docs/api-reference.md) | every prop, ref method and hook |
| [Recipes](docs/recipes.md) | copy-paste solutions to common tasks |
| [List pages guide](docs/list-pages.md) | build a search + table + pager page with the built-in pieces |
| [FAQ and limits](docs/faq.md) | what's not included, migrating from AG Grid, troubleshooting |
| [Usage guidance for AI assistants](docs/usage-guidance.md) | rules of thumb for code generators |

Entry points: `tenag-grid` (grid, client), `tenag-grid/query` (TanStack Query hooks, client), `tenag-grid/theme` (token helpers,
safe in Server Components) and `tenag-grid/styles.css`.

## 🤝 Contributing

tenAG is built in the open and **contributions of every size are welcome**: bug reports, docs fixes, tests, new features.

### How pull requests work here

**One pull request = one bug fix or one feature.** Pick a single thing, fix it, and open a PR for just that.
Please don't bundle several fixes or features into one PR, even when they are related. Small, focused PRs get reviewed and merged faster, are easier to test, and are simple to revert if something goes wrong.

1. 🔎 **Pick one thing.** Choose an issue (look for `good first issue`) or open one for the bug or feature you want to work on. Say you are working on it so nobody duplicates the effort.
2. 🌿 **Branch from `main`** with a clear name: `fix/date-filter-timezone`, `feat/column-pinning-menu`, `docs/server-data-example`.
3. 🛠️ **Make the change**, keeping to that one thing. Found another bug on the way? Open a separate issue or PR for it.
4. 🧪 **Add a test.** For a bug fix, the test should fail without your change and pass with it.
5. ✅ **Run the checks:** `pnpm typecheck && pnpm test && pnpm build`.
6. 📬 **Open the PR** and fill in the [pull request template](.github/PULL_REQUEST_TEMPLATE.md). Describe the one change, why it is needed, and how to test it.
7. 🔁 **Respond to review.** A maintainer will review it; push follow-up commits to the same branch.

### Other ways to help

- 🐛 Found a bug? [Open an issue](https://github.com/harimalam/tenag/issues/new/choose) with a minimal reproduction.
- 💡 Have an idea? Start a feature request so we can agree on the API first.
- 🔒 Found a vulnerability? See [SECURITY.md](SECURITY.md).
- 📜 Everyone is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

Good first contributions: translations of `locale` strings, extra recipes, edge-case tests, accessibility checks, and the items listed under "not included" in the [FAQ](docs/faq.md). Full details are in [CONTRIBUTING.md](CONTRIBUTING.md).

## 👥 Contributors

Thanks to everyone who has contributed to tenAG. This list updates automatically from GitHub.

<a href="https://github.com/harimalam/tenag/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=harimalam/tenag" alt="tenAG contributors" />
</a>

## 🗺️ Roadmap

Built: everything in the table above. Open for contributors: server-side grouping and aggregation, a tool-panel
sidebar, a drag-and-drop pivot builder, richer cell editors (rich select, date picker), edge auto-scroll while
range-selecting.

## 📄 License

[MIT](LICENSE) © tenAG contributors. Free for personal and commercial use.
