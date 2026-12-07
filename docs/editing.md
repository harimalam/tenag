# Editing and clipboard

## Inline editing

```tsx
const columns: GridColumnDef<Deal>[] = [
  { accessorKey: "name", header: "Name", meta: { editable: true, validate: (v) => (String(v).trim() ? null : "Required") } },
  { accessorKey: "stage", header: "Stage", meta: { editable: true, editor: "select", options: ["Lead", "Won", "Lost"] } },
  { accessorKey: "amount", header: "Amount", meta: { editable: true, editor: "number" } },
];

const [rows, setRows] = useState(initial);
<DataGrid
  data={rows}
  columns={columns}
  getRowId={(r) => r.id}
  onCellEdit={(e) => setRows((rs) => rs.map((r) => (r.id === e.rowId ? { ...r, [e.columnId]: e.newValue } : r)))}
/>
```

Editors: `text`, `number`, `date`, `select`, `largeText`, `checkbox`. Start editing with Enter, F2, a double-click or by typing; Enter commits, Escape cancels, Tab commits and moves on. `editable` can be a function of the row.

`validate` returns an error message to reject a value; the cell stays in edit mode and shows the message.

## `onCellEdit` event

```ts
interface CellEditEvent<T> {
  rowId: string;
  columnId: string;
  oldValue: unknown;
  newValue: unknown;
  row: T;
  source: "edit" | "fill" | "paste" | "undo" | "redo";
  group?: number;
}
```

Undo and redo arrive as further `onCellEdit` calls. Edits that share `group` came from one paste or fill and undo together.

## Undo / redo

Ctrl+Z and Ctrl+Y (or `api.undo()` / `api.redo()`) replay edits through `onCellEdit`.

## Range selection

```tsx
<DataGrid rangeSelection ... />
```

- Drag, or Shift+arrows, to select a block of cells. Ctrl+A selects everything.
- **Copy**: Ctrl+C copies the block as tab-separated text (pastes into Excel and Sheets).
- **Paste**: Ctrl+V pastes a block into editable cells. A single value fills the whole selection.
- **Delete** clears editable cells in the range.
- **Fill handle**: drag the square at the corner of the selection to continue number series (1, 2 → 3, 4, 5) or repeat text.

## Optimistic saves

With TanStack Query, `useOptimisticCellEdit` updates the cache immediately, saves in the background and rolls back on failure. See [Server data](server-data.md).

## Context menu

`contextMenu` enables right-click (or Shift+F10 / the menu key) with copy, copy with headers, export, pin row and auto-size. Pass a function to add or replace items:

```tsx
contextMenu={({ defaultItems, value, row }) => [
  ...defaultItems,
  { id: "open", label: `Open ${value}`, separator: true, onSelect: () => open(row) },
]}
```
