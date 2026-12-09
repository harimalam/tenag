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
  onCellEdit={(e) => setRows((rs) => rs.map((r) => (r.id === e.rowId ? applyCellEdit(r, e) : r)))}
/>
```

Editors: `text`, `number`, `date`, `select`, `largeText`, `checkbox`. Start editing with Enter, F2, a double-click or by typing; Enter commits, Escape cancels, Tab commits and moves on. `editable` can be a function of the row.

`validate` returns an error message to reject a value; the cell stays in edit mode and shows the message.

## `onCellEdit` event

```ts
interface CellEditEvent<T> {
  rowId: string;
  columnId: string;
  /** The column's accessorKey ("address.city"); undefined for accessorFn columns. */
  field?: string;
  oldValue: unknown;
  newValue: unknown;
  row: T;
  source: "edit" | "fill" | "paste" | "undo" | "redo";
  group?: number;
}
```

Undo and redo arrive as further `onCellEdit` calls. Edits that share `group` came from one paste or fill and undo together.

Write the value to `field`, not `columnId`. TanStack gives `accessorKey: "address.city"` the column id `address_city`, and a column with its own `id` is not named after a field at all. `applyCellEdit(row, edit)` (from `tenag-grid`) returns a copy of the row with the value at `field`, copying each level of a nested path. It throws for `accessorFn` columns, whose field the grid cannot know: update those rows yourself.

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

Pasted text is converted the way the column's editor converts input, and cells whose text does not fit are skipped (left unchanged, with no `onCellEdit`):

- `number`: a plain decimal number (`1.5`, `-2`, `1e3`). `Infinity`, hex such as `0x10` and thousands separators are skipped.
- `date`: an ISO day, `YYYY-MM-DD`, stored as that string. A time after the day (`2024-01-02 09:30`, which is what the grid copies from a date-time cell) is dropped. Other formats such as `01/02/2024` are skipped, because day and month order is ambiguous.
- `checkbox`: `true`, `yes`, `1` or `false`, `no`, `0` (any case); anything else is skipped.
- `select`: one of the column's `options`, by value or label.
- `validate` must accept the value.

Blank text clears a cell the way Delete does. Delete leaves `null` in number and date cells, `false` in checkbox cells and `""` elsewhere. If the column's `validate` rejects that empty value (a required field, for example), Delete leaves the cell unchanged and no `onCellEdit` is sent.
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
