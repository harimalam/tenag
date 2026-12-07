# Usage guidance for code generators

Short rules for AI assistants and other tools that generate code with tenag. Humans may find the checklist useful too.

Machine-readable references ship in the npm package: `llms.txt` (index), `llms-full.txt` (complete reference) and `AGENTS.md` (setup checklist and pitfalls), all under `node_modules/@harimalam/tenag/`.

## Checklist

1. Add `"use client"` to the file that renders `<DataGrid>`.
2. Import `@harimalam/tenag/styles.css` once.
3. Pass `getRowId` and `height`.
4. Keep `columns` stable (module scope or `useMemo`).
5. Handle `onCellEdit` / `onRowReorder`; the grid never mutates `data`.
6. Put grid features in `columns[].meta` (`filterType`, `editable`, `editor`, `total`, `aggregation`, `flex`).
7. For server data use the hooks from `@harimalam/tenag/query` instead of wiring `serverSide` by hand.

## Not AG Grid

tenag uses `data` and `columns` (TanStack column defs). There is no `rowData`, `columnDefs`, `colDef` or `AgGridReact`. See the [migration table](faq.md#migrating-from-ag-grid).

## Don't promise what is not built

Check [FAQ and limits](faq.md) before claiming a feature, for example server-side grouping or a tool-panel sidebar.
