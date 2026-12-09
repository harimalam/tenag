import type { Column, RowData } from "@tanstack/react-table";
import type { GridFeatures } from "./features";
import type { ResolvedGridLocale } from "./locale";
import type { MenuItem } from "./Menu";
import type { useGridViews } from "./persist";
import type { GridApi } from "./types";
import type { GridTable } from "./useGrid";

/** Header text when the column def has a string header, otherwise the column id. */
export const columnLabel = <T extends RowData>(column: Column<GridFeatures, T, unknown>): string =>
  typeof column.columnDef.header === "string" ? column.columnDef.header : column.id;

interface CellMenuContext<T extends RowData> {
  table: GridTable<T>;
  locale: ResolvedGridLocale;
  api: GridApi;
  rowId: string;
  columnId: string;
  excelExport: boolean;
  csvExport: boolean;
  /** Present when integrated charts can use the current range. */
  onChartRange?: () => void;
}

export function cellMenuItems<T extends RowData>(ctx: CellMenuContext<T>): MenuItem[] | null {
  const { table, locale, api, rowId, columnId } = ctx;
  const row = table.getRow(rowId);
  const column = table.getColumn(columnId);
  if (!row || !column || row.getIsGrouped()) return null;

  const value = row.getValue(columnId);
  const text = value == null ? "" : String(value);
  const copy = (payload: string) => () => void navigator.clipboard?.writeText(payload);

  return [
    { id: "copy", label: locale.copy, onSelect: copy(text) },
    { id: "copy-h", label: locale.copyWithHeaders, onSelect: copy(`${columnLabel(column)}\n${text}`) },
    ...(ctx.onChartRange ? [{ id: "chart", label: locale.chartRange, onSelect: ctx.onChartRange, separator: true }] : []),
    ...(ctx.excelExport ? [{ id: "xlsx", label: locale.exportExcel, onSelect: () => api.exportXlsx() }] : []),
    ...(ctx.csvExport ? [{ id: "csv", label: locale.exportCsv, onSelect: () => api.exportCsv(), separator: true }] : []),
    ...(row.getIsPinned()
      ? [{ id: "unpin", label: locale.unpinRow, onSelect: () => api.pinRow(rowId, false), separator: true }]
      : [
          { id: "pin-top", label: locale.pinRowTop, onSelect: () => api.pinRow(rowId, "top"), separator: true },
          { id: "pin-bottom", label: locale.pinRowBottom, onSelect: () => api.pinRow(rowId, "bottom") },
        ]),
    { id: "autosize", label: locale.autoSizeColumn, onSelect: () => api.autoSizeColumns([columnId]) },
  ];
}

export function columnMenuItems<T extends RowData>(column: Column<GridFeatures, T, unknown>, locale: ResolvedGridLocale, api: GridApi): MenuItem[] {
  const pinned = column.getIsPinned();
  return [
    ...(column.getCanSort()
      ? [
          { id: "asc", label: locale.sortAsc, onSelect: () => column.toggleSorting(false) },
          { id: "desc", label: locale.sortDesc, onSelect: () => column.toggleSorting(true) },
          { id: "clear", label: locale.clearSort, onSelect: () => column.clearSorting(), disabled: !column.getIsSorted() },
        ]
      : []),
    ...(column.getCanPin()
      ? [
          { id: "pin-l", label: locale.pinLeft, onSelect: () => column.pin("start"), separator: true, disabled: pinned === "start" },
          { id: "pin-r", label: locale.pinRight, onSelect: () => column.pin("end"), disabled: pinned === "end" },
          { id: "unpin", label: locale.unpinColumn, onSelect: () => column.pin(false), disabled: !pinned },
        ]
      : []),
    { id: "autosize", label: locale.autoSizeColumn, onSelect: () => api.autoSizeColumns([column.id]), separator: true },
    ...(column.getCanHide() ? [{ id: "hide", label: locale.hideColumn, onSelect: () => column.toggleVisibility(false) }] : []),
  ];
}

export function viewsMenuItems(store: ReturnType<typeof useGridViews>, locale: ResolvedGridLocale, api: GridApi): MenuItem[] {
  const { views } = store;
  return [
    ...views.map((v) => ({
      id: `v-${v.name}`,
      label: v.name,
      onSelect: () => {
        const state = store.getViewState(v.name);
        if (state) api.setState(state);
      },
    })),
    ...(views.length === 0 ? [{ id: "none", label: locale.noViews, onSelect: () => {}, disabled: true }] : []),
    {
      id: "save",
      label: locale.saveView,
      separator: true,
      onSelect: () => {
        const name = window.prompt(locale.viewName)?.trim();
        if (name) store.saveView(name, api.getState());
      },
    },
    ...views.map((v, i) => ({ id: `d-${v.name}`, label: `${locale.deleteView}: ${v.name}`, separator: i === 0, onSelect: () => store.deleteView(v.name) })),
  ];
}
