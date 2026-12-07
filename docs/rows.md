# Rows

## Selection

```tsx
<DataGrid selection="multiple" ... />   // or "single"
```

A checkbox column appears; Shift+click selects a range and the header checkbox selects all. Read the result with `ref.current.getSelectedRowIds()` or the `rowSelection` slice of `state`.

## Pinned rows

```tsx
<DataGrid pinnedTopRows={["r1"]} pinnedBottomRows={["total"]} ... />
```

Users can pin or unpin from the context menu; in code use `api.pinRow(id, "top" | "bottom" | false)`. Pinned rows are part of keyboard navigation.

## Row drag

```tsx
<DataGrid rowDrag onRowReorder={({ fromId, toId, fromIndex, toIndex }) => setRows(move(rows, fromIndex, toIndex))} ... />
```

Drag handles are disabled with an explanatory tooltip while sorting or filters are active, because the order would not be meaningful. The grid does not reorder your data: update your own array in `onRowReorder`.

## Row height

`rowHeight` (default 40) sets a fixed height, the fast path. `autoRowHeight` lets rows grow to fit wrapped content and measures them.

## Tree data

```tsx
<DataGrid getSubRows={(node) => node.children} defaultExpanded ... />
```

Parents get an expand chevron in the first column. ArrowRight / ArrowLeft expand and collapse the focused row. `api.expandAll()` and `api.collapseAll()` open and close everything.

## Master / detail

```tsx
<DataGrid
  masterDetail={{ height: 180, render: (row) => <OrderLines orderId={row.id} />, canExpand: (row) => row.hasLines }}
  ... />
```

An expanded row is followed by a full-width detail panel with a fixed `height`. The panel can contain another `DataGrid`.

## Full-width rows

```tsx
<DataGrid fullWidthRows={{ when: (r) => r.isSection, render: (r) => <strong>{r.title}</strong>, height: 44 }} ... />
```

Matching rows ignore the column layout and span the whole grid (section headers, notes). They stay in place while scrolling horizontally and are skipped in CSV and Excel exports.

## Row styling and events

- `rowClass={(row) => (row.overdue ? "is-overdue" : undefined)}`
- `onRowClick={(row, event) => ...}`
- `striped` for zebra rows
- `flashChanges` briefly highlights cells whose value changed (useful for live data)
