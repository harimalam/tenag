import { OP_LABEL, type AdvOp } from "./advanced";

/**
 * All user-visible strings. Override any subset with the `locale` prop.
 *
 * Keys added after 0.1 are optional, so a full translation written against an older version still type-checks;
 * missing ones fall back to `defaultLocale`.
 */
export interface GridLocale {
  loading: string;
  noRows: string;
  rowDragBlocked: string;
  setSelected: string;
  setSelectAll: string;
  clearAll: string;
  searchValues: string;
  exportExcel: string;
  views: string;
  saveView: string;
  deleteView: string;
  viewName: string;
  noViews: string;
  advancedFilter: string;
  advAnd: string;
  advOr: string;
  advAddCondition: string;
  advAddGroup: string;
  advRemove: string;
  groupBy: string;
  addGroupColumn: string;
  chart: string;
  chartBar: string;
  chartLine: string;
  chartPie: string;
  chartRange: string;
  close: string;
  noChartData: string;
  statusBar: string;
  statusRows: string;
  statusOf: string;
  statusSelected: string;
  contextMenu: string;
  columnMenu: string;
  copy: string;
  copyWithHeaders: string;
  pinRowTop: string;
  pinRowBottom: string;
  unpinRow: string;
  autoSizeColumn: string;
  sortAsc: string;
  sortDesc: string;
  clearSort: string;
  pinLeft: string;
  pinRight: string;
  unpinColumn: string;
  hideColumn: string;
  total: string;
  pageTotal: string;
  selectedTotal: string;
  columns: string;
  quickFilter: string;
  clearFilters: string;
  filterBy: string;
  filterPlaceholder: string;
  numberPlaceholder: string;
  all: string;
  yes: string;
  no: string;
  selectAll: string;
  selectRow: string;
  dragColumn: string;
  dragRow: string;
  rowsPerPage: string;
  page: string;
  of: string;
  first: string;
  previous: string;
  next: string;
  last: string;
  exportCsv: string;
  // Added in 0.2; optional so existing translations keep compiling.
  /** Screen-reader name of the checkbox column header in single selection mode. */
  selectColumn?: string;
  /** Screen-reader name of the row-drag handle column header. */
  dragHandleColumn?: string;
  expandGroup?: string;
  collapseGroup?: string;
  expandRow?: string;
  collapseRow?: string;
  pagination?: string;
  /** Error shown by the number editor. */
  notANumber?: string;
  /** Shown when a typed date is incomplete or not a real day. */
  invalidDate?: string;
  /** Label of the calendar button next to date fields. */
  pickDate?: string;
  advGroup?: string;
  advMatch?: string;
  advColumn?: string;
  advOperator?: string;
  advValue?: string;
  advValueTo?: string;
  /** Label of the operator button in the filter row. */
  filterOperator?: string;
  /** Filter popup: joiners between the two conditions, the reset button, and the second condition's label. */
  filterAnd?: string;
  filterOr?: string;
  filterReset?: string;
  filterClear?: string;
  filterSecond?: string;
  /** Advanced filter operator names. Missing entries fall back to English. */
  advOperators?: Partial<Record<AdvOp, string>>;
  /** Formats numbers in totals, group rows, the status bar, the pager and charts. */
  formatNumber?: (value: number) => string;
}

/** A locale with every key present: `defaultLocale`, and what the grid uses after merging the `locale` prop into it. */
export type ResolvedGridLocale = Required<GridLocale>;

const EN_NUMBER = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export const defaultLocale: ResolvedGridLocale = {
  loading: "Loading…",
  noRows: "No rows to display",
  rowDragBlocked: "Clear sorting and filters to reorder rows",
  setSelected: "selected",
  setSelectAll: "Select all",
  clearAll: "Clear",
  searchValues: "Search values",
  exportExcel: "Export Excel",
  views: "Views",
  saveView: "Save current view…",
  deleteView: "Delete view",
  viewName: "Name for this view",
  noViews: "No saved views",
  advancedFilter: "Advanced filter",
  advAnd: "Match all (AND)",
  advOr: "Match any (OR)",
  advAddCondition: "+ Condition",
  advAddGroup: "+ Group",
  advRemove: "Remove",
  groupBy: "Group by",
  addGroupColumn: "Add column…",
  chart: "Chart",
  chartBar: "Bar",
  chartLine: "Line",
  chartPie: "Pie",
  chartRange: "Chart this range",
  close: "Close",
  noChartData: "Select cells with numbers to chart.",
  statusBar: "Status",
  statusRows: "Rows",
  statusOf: "of",
  statusSelected: "Selected",
  contextMenu: "Cell menu",
  columnMenu: "Column menu",
  copy: "Copy",
  copyWithHeaders: "Copy with headers",
  pinRowTop: "Pin row to top",
  pinRowBottom: "Pin row to bottom",
  unpinRow: "Unpin row",
  autoSizeColumn: "Auto-size this column",
  sortAsc: "Sort ascending",
  sortDesc: "Sort descending",
  clearSort: "Clear sort",
  pinLeft: "Pin left",
  pinRight: "Pin right",
  unpinColumn: "Unpin column",
  hideColumn: "Hide column",
  total: "Total",
  pageTotal: "Page total",
  selectedTotal: "Selected",
  columns: "Columns",
  quickFilter: "Search…",
  clearFilters: "Clear filters",
  filterBy: "Filter",
  filterPlaceholder: "Filter…",
  numberPlaceholder: ">10, 5-20",
  all: "All",
  yes: "Yes",
  no: "No",
  selectAll: "Select all rows",
  selectRow: "Select row",
  dragColumn: "Drag to reorder",
  dragRow: "Drag to reorder row",
  rowsPerPage: "Rows per page",
  page: "Page",
  of: "of",
  first: "First page",
  previous: "Previous page",
  next: "Next page",
  last: "Last page",
  exportCsv: "Export CSV",
  selectColumn: "Select",
  dragHandleColumn: "Row drag handle",
  expandGroup: "Expand group",
  collapseGroup: "Collapse group",
  expandRow: "Expand row",
  collapseRow: "Collapse row",
  pagination: "Pagination",
  notANumber: "Not a number",
  invalidDate: "Use dd/mm/yyyy",
  pickDate: "Pick a date",
  advGroup: "Group",
  advMatch: "Match",
  advColumn: "Column",
  advOperator: "Operator",
  advValue: "Value",
  advValueTo: "Value to",
  filterOperator: "Filter operator",
  filterAnd: "AND",
  filterOr: "OR",
  filterReset: "Reset",
  filterClear: "Clear",
  filterSecond: "Second condition",
  advOperators: OP_LABEL,
  formatNumber: (value) => EN_NUMBER.format(value),
};
