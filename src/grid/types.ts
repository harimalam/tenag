import type {
  ColumnDef, ColumnFiltersState, ColumnOrderState, PaginationState, ColumnPinningState, ColumnVisibilityState, RowPinningState, RowSelectionState, ColumnSizingState, RowData, SortingState, GroupingState, ExpandedState,
} from "@tanstack/react-table";
import type { ReactNode } from "react";
import type { GridFeatures } from "./features";
import type { GridLocale } from "./locale";
import type { CellEditEvent } from "./interaction";
import type { CsvOptions } from "./csv";
import type { TotalsOptions } from "./Totals";
import type { MenuItem } from "./Menu";
import type { AdvGroup } from "./advanced";
import type { PivotConfig } from "./pivot";
export type { PivotConfig, PivotAgg } from "./pivot";
export type { AdvGroup, AdvCondition, AdvOp } from "./advanced";
import type { StatusBarOptions } from "./StatusBar";
export type { MenuItem } from "./Menu";
export type { StatusBarOptions } from "./StatusBar";
export type { TotalsOptions, TotalScope } from "./Totals";
export type { CsvOptions } from "./csv";
export type { CellEditEvent } from "./interaction";

export type { ColumnMetaOptions } from "./filters";

/** A TanStack Table v9 column def. Put grid features in `meta` (filterType, editable, total, aggregation, flex, ...). */
export type GridColumnDef<T extends RowData> = ColumnDef<GridFeatures, T>;

/** Serializable grid state. Every slice is optional so it can be partially controlled. */
export interface GridState {
  sorting: SortingState;
  columnPinning: ColumnPinningState;
  columnSizing: ColumnSizingState;
  columnVisibility: ColumnVisibilityState;
  columnOrder: ColumnOrderState;
  rowSelection: RowSelectionState;
  rowPinning: RowPinningState;
  columnFilters: ColumnFiltersState;
  globalFilter: string;
  pagination: PaginationState;
  /** Column ids rows are grouped by, outermost first. */
  grouping: GroupingState;
  /** Expanded group rows (`true` = all). */
  expanded: ExpandedState;
  /** Advanced filter tree (nested AND/OR). Applied on the client; with `serverSide` read it from state and send it to your API. */
  advancedFilter?: AdvGroup | null;
}

export interface DataGridClassNames {
  root?: string;
  header?: string;
  headerCell?: string;
  toolbar?: string;
  row?: string;
  cell?: string;
}

/** Imperative handle available through `ref`. */
export interface GridApi {
  scrollToRow(index: number, align?: "start" | "center" | "end" | "auto"): void;
  getState(): GridState;
  setState(next: Partial<GridState>): void;
  resetState(): void;
  /** Ids of the selected rows. */
  getSelectedRowIds(): string[];
  selectAll(selected?: boolean): void;
  /** Filtered + sorted rows as CSV text. */
  getCsv(options?: CsvOptions): string;
  /** Download the CSV file. */
  exportCsv(options?: CsvOptions): void;
  clearFilters(): void;
  focusCell(rowId: string, columnId: string): void;
  startEditing(rowId: string, columnId: string): void;
  stopEditing(): void;
  undo(): void;
  redo(): void;
  pinRow(rowId: string, position: "top" | "bottom" | false): void;
  /** Fit columns to their content (header + first 500 rows). Defaults to all visible columns. */
  autoSizeColumns(columnIds?: string[]): void;
  /** Export as .xlsx (bytes). Same options as CSV; `fileName` is used by exportXlsx. */
  getXlsx(opts?: CsvOptions & { sheetName?: string }): Uint8Array;
  exportXlsx(opts?: CsvOptions & { sheetName?: string }): void;
  expandAll(): void;
  collapseAll(): void;
}

/**
 * Props of `<DataGrid>`. Only `data` and `columns` are required; pass `getRowId` and `height` in practice.
 * Column features live in each column's `meta` (see `ColumnMetaOptions`). Full reference: llms-full.txt in the package.
 */
export interface DataGridProps<T extends RowData> {
  /** Rows to show. The grid never mutates this array: handle `onCellEdit` / `onRowReorder` and update your own state. */
  data: T[];
  /** TanStack column defs (`accessorKey`, `header`, `size`, `cell`, ...). Keep the array stable (module scope or useMemo). */
  columns: GridColumnDef<T>[];
  /** Unique, stable row id. Defaults to the row index. */
  getRowId?: (row: T, index: number) => string;
  height?: number | string;
  /** Initial pinning (uncontrolled). Use `state.columnPinning` to control it. */
  pinnedStart?: string[];
  pinnedEnd?: string[];
  /** Controlled state slices. Slices left out stay internal. */
  state?: Partial<GridState>;
  onStateChange?: (state: GridState) => void;
  /** Column ids hidden initially (uncontrolled). */
  hiddenColumns?: string[];
  /** Row selection with a checkbox column. */
  selection?: "single" | "multiple";
  /** Applied whenever it changes (e.g. restored from storage). Unlike `state` it does not lock the slices. */
  initialState?: Partial<GridState>;
  /** Toolbar button that downloads the filtered, sorted rows as CSV. */
  csvExport?: boolean | CsvOptions;
  /** Text direction. Flips resize handles, arrow keys and sticky columns. */
  dir?: "ltr" | "rtl";
  /** Render every row (no virtualization) so the whole grid prints. */
  printLayout?: boolean;
  loadingOverlay?: React.ReactNode;
  emptyOverlay?: React.ReactNode;
  /** Called for every committed edit, paste, undo and redo. Apply it to your data (the grid never mutates `data`). */
  onCellEdit?: (edit: CellEditEvent<T>) => void;
  /** Called when the user scrolls within `endReachedThreshold` rows of the end (infinite scroll). */
  onEndReached?: () => void;
  endReachedThreshold?: number;
  /** Briefly highlight cells whose value changed. */
  flashChanges?: boolean;
  /** Native tooltip with the full cell text. */
  cellTooltips?: boolean;
  /** Floating filter row under the headers. Set `meta.filterType` ("text" | "number" | "date" | "boolean") per column. */
  filterable?: boolean;
  /** Quick-filter search box in the toolbar (searches all text/number columns). */
  quickFilter?: boolean;
  /** Extra row predicate applied before the grid's own filters. */
  externalFilter?: (row: T) => boolean;
  /** Client or server pagination controls. */
  pagination?: boolean | { pageSize?: number; pageSizes?: number[] };
  /** Sorting, filtering and paging are done by your API: the grid only reports state. Pass `rowCount`. */
  serverSide?: boolean;
  rowCount?: number;
  /** Debounce (ms) for filter inputs. Default 250. */
  filterDebounce?: number;
  /**
   * Show the operator button (and its popup with a second AND/OR condition) next to each filter input. Default true.
   * `false` gives plain inputs that use each column's default operator (contains, equals, on).
   */
  filterOperators?: boolean;
  /**
   * The box around the clicked cell. `"always"` (default), `"keyboard"` (only while navigating with the keyboard, so mouse clicks
   * leave no box) or `"none"`. Keyboard navigation, copy and screen-reader focus work in every mode.
   */
  cellFocus?: "always" | "keyboard" | "none";
  /** Override any UI string. */
  locale?: Partial<GridLocale>;
  /** Rows pinned initially (by row id). */
  pinnedTopRows?: string[];
  pinnedBottomRows?: string[];
  /** Rows grow to fit wrapped content instead of using a fixed height. */
  autoRowHeight?: boolean;
  /** Show a drag handle column and allow reordering rows. Your data order is yours: update it in `onRowReorder`. */
  rowDrag?: boolean;
  onRowReorder?: (move: { fromId: string; toId: string; fromIndex: number; toIndex: number }) => void;
  /** Extra class(es) for a row, from its data. */
  rowClass?: (row: T) => string | undefined;
  onRowClick?: (row: T, event: React.MouseEvent) => void;
  /** Rows that span the whole grid instead of using columns (section headers, detail panels). Skipped in CSV. */
  fullWidthRows?: { when: (row: T) => boolean; render: (row: T) => ReactNode; height?: number };
  /** Show the data as a pivot table (client-side). `data` and `columns` stay the raw ones; the grid pivots them. */
  pivot?: PivotConfig;
  /** Toolbar "Chart" button and "Chart range" menu item: bar, line or pie of the selected block (or the visible rows). */
  charts?: boolean;
  /** Server-side row model: rows for which this returns true render as loading skeletons. */
  isPlaceholderRow?: (row: T) => boolean;
  /** Fires (debounced) with the first and last visible row index; use it to load blocks of rows on demand. */
  onVisibleRowsChange?: (first: number, last: number) => void;
  /** Toolbar button that opens a nested AND/OR condition builder. */
  advancedFilter?: boolean;
  /** Bar above the grid to add/remove/reorder the group-by columns. */
  groupPanel?: boolean;
  /** Select blocks of cells by dragging or Shift+arrows, copy/paste them as TSV, and drag the fill handle. */
  rangeSelection?: boolean;
  /** Tree data: return a row's children. Parent rows get an expand chevron in the first column. */
  getSubRows?: (row: T) => T[] | undefined;
  /** Expandable detail panel under a row (chevron in the first column). Fixed height; may contain another DataGrid. */
  masterDetail?: { render: (row: T) => ReactNode; height?: number; canExpand?: (row: T) => boolean };
  /** Start with every expandable row (tree / groups / detail) open. */
  defaultExpanded?: boolean;
  /** Toolbar "Views" menu: save the current sort/filters/columns under a name and re-apply it later (localStorage). */
  views?: boolean | { storageKey?: string };
  /** Toolbar button + `api.exportXlsx()` for .xlsx download. */
  excelExport?: boolean | (CsvOptions & { sheetName?: string });
  /** Row count / selection summary under the grid. */
  statusBar?: boolean | StatusBarOptions;
  /** Right-click (or Shift+F10 / the menu key) on a cell. `true` = default items; a function can add or replace items. */
  contextMenu?: boolean | ((ctx: { rowId: string; columnId: string; value: unknown; row: T; defaultItems: MenuItem[]; api: GridApi }) => MenuItem[] | undefined);
  /** A ⋮ menu in every column header: sort, pin, hide, auto-size. */
  columnMenu?: boolean;
  /** Pinned total row(s) at the bottom. Set `meta.total` on the columns to total. `true` = defaults. */
  totals?: boolean | TotalsOptions;
  /** Smooth CSS transitions when rows move (sort, filter, reorder) and groups open. Default true; honours prefers-reduced-motion. */
  animate?: boolean;
  /** Group rows by these column ids (use `meta.aggregation` on columns for group totals). */
  groupBy?: string[];
  /** Render only the visible slice of the scrolling columns. `"auto"` (default) turns it on at 30+ columns. */
  virtualizeColumns?: boolean | "auto";
  /** Show the column chooser button. */
  columnChooser?: boolean;
  /** Accessible name of the grid (for screen readers): a short label such as "Tests". */
  ariaLabel?: string;
  /** Id of an element (such as your page title) that names the grid. */
  ariaLabelledBy?: string;
  /** Drag headers to reorder columns, like AG Grid. Default true; pass `false` to turn it off (or `meta.movable: false` on one column). */
  reorderableColumns?: boolean;
  striped?: boolean;
  loading?: boolean;
  emptyMessage?: string;
  className?: string;
  classNames?: DataGridClassNames;
  overscan?: number;
  rowHeight?: number;
}
