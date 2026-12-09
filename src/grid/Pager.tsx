"use client";

import type { RowData } from "@tanstack/react-table";
import type { ResolvedGridLocale } from "./locale";
import type { GridTable } from "./useGrid";

export function Pager<T extends RowData>({
  table, locale, pageSizes,
}: { table: GridTable<T>; locale: ResolvedGridLocale; pageSizes: number[] }) {
  const { pageIndex, pageSize } = table.state.pagination;
  const total = table.getRowCount();
  const from = total === 0 ? 0 : pageIndex * pageSize + 1;
  const to = Math.min(total, (pageIndex + 1) * pageSize);
  return (
    <div className="tenag__pager" role="navigation" aria-label={locale.pagination}>
      <label className="tenag__pager-size">
        {locale.rowsPerPage}
        <select value={pageSize} onChange={(e) => table.setPageSize(Number(e.target.value))}>
          {pageSizes.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </label>
      <span className="tenag__pager-range">{from}–{to} {locale.of} {locale.formatNumber(total)}</span>
      <button className="tenag__btn" aria-label={locale.first} disabled={!table.getCanPreviousPage()} onClick={() => table.firstPage()}>«</button>
      <button className="tenag__btn" aria-label={locale.previous} disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()}>‹</button>
      <span>{locale.page} {pageIndex + 1} {locale.of} {Math.max(1, table.getPageCount())}</span>
      <button className="tenag__btn" aria-label={locale.next} disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}>›</button>
      <button className="tenag__btn" aria-label={locale.last} disabled={!table.getCanNextPage()} onClick={() => table.lastPage()}>»</button>
    </div>
  );
}
