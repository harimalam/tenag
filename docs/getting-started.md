# Getting started

## Install

```bash
npm install tenag-grid          # or: pnpm add tenag-grid / yarn add tenag-grid / bun add tenag-grid
npm install @tanstack/react-query    # only for `tenag-grid/query`
```

Package page: [npmjs.com/package/tenag-grid](https://www.npmjs.com/package/tenag-grid).

Peer dependencies: `react` and `react-dom` 18.3+ or 19. `@tanstack/react-query` v5 is optional and only needed for the hooks in `tenag-grid/query`.

## Add the styles

Import the stylesheet once, globally. All rules live in `@layer tenag`, so your own CSS wins without `!important`. With Tailwind v4, declare the layer order first so its utilities win too (see [Theming](theming.md#tailwind)):

```css
/* app/globals.css */
@import "tenag-grid/styles.css";

/* with Tailwind v4 instead: */
@layer theme, base, tenag, components, utilities;
@import "tailwindcss";
@import "tenag-grid/styles.css";
```

or in a root layout: `import "tenag-grid/styles.css";`.

## Render a grid

```tsx
"use client";
import { DataGrid, type GridColumnDef } from "tenag-grid";

type Person = { id: string; name: string; age: number };

const columns: GridColumnDef<Person>[] = [
  { accessorKey: "name", header: "Name", size: 200 },
  { accessorKey: "age", header: "Age", size: 90, meta: { filterType: "number" } },
];

export function People({ people }: { people: Person[] }) {
  return <DataGrid data={people} columns={columns} getRowId={(p) => p.id} height={480} />;
}
```

Three props matter on day one:

| Prop | Why |
|---|---|
| `getRowId` | gives each row a stable id; selection, editing, pinning and animations depend on it |
| `height` | the scroll area of the grid (number of pixels or any CSS length); rows are virtualized inside it |
| `columns` | keep the array stable (module scope or `useMemo`) so column state is not reset on every render |

## Next.js App Router

The grid is a Client Component. Fetch on the server, pass plain data into a small client wrapper, and keep the column definitions (they contain functions) in a client module.

```tsx
// app/people/page.tsx (Server Component)
import { PeopleGrid } from "./people-grid";

export default async function Page() {
  const people = await db.person.findMany();
  return <PeopleGrid people={people} />;
}
```

```tsx
// app/people/people-grid.tsx
"use client";
import { DataGrid } from "tenag-grid";
import { columns, type Person } from "./columns";

export function PeopleGrid({ people }: { people: Person[] }) {
  return <DataGrid data={people} columns={columns} getRowId={(p) => p.id} height="70vh" />;
}
```

`tenag-grid/theme` has no client-only code and can be used from Server Components.

## Turn features on

Most features are one prop away:

```tsx
<DataGrid
  data={rows}
  columns={columns}
  getRowId={(r) => r.id}
  height={520}
  filterable          // floating filter row
  quickFilter         // search box
  selection="multiple"
  columnChooser
  reorderableColumns
  csvExport
  pagination={{ pageSize: 25 }}
/>
```

## The grid never mutates your data

Edits, row reorders and undo/redo are reported through `onCellEdit` and `onRowReorder`. You apply them to your state (or send them to your API) and pass the new `data` back in. See [Editing](editing.md).

## Next steps

- [Columns](columns.md)
- [Server data](server-data.md)
- [Theming](theming.md)
