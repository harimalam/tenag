"use client";

import type { RowData } from "@tanstack/react-table";
import type { ResolvedGridLocale } from "./locale";
import type { GridTable } from "./useGrid";

/** Bar above the grid: chips for the columns rows are grouped by, plus a picker to add more. */
export function GroupPanel<T extends RowData>({ table, locale }: { table: GridTable<T>; locale: ResolvedGridLocale }) {
  const grouping = table.state.grouping;
  const label = (id: string) => {
    const h = table.getColumn(id)?.columnDef.header;
    return typeof h === "string" ? h : id;
  };
  const available = table.getAllLeafColumns().filter((c) => !c.id.startsWith("__") && c.getCanGroup() && !grouping.includes(c.id));
  const move = (i: number, d: number) => {
    const next = [...grouping];
    const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j]!, next[i]!];
    table.setGrouping(next);
  };
  return (
    <div className="tenag__gpanel" role="group" aria-label={locale.groupBy}>
      <span className="tenag__gpanel-label">{locale.groupBy}:</span>
      {grouping.map((id, i) => (
        <span key={id} className="tenag__chip">
          {i > 0 && <button type="button" className="tenag__link" aria-label={`Move ${label(id)} earlier`} onClick={() => move(i, -1)}>‹</button>}
          {label(id)}
          {i < grouping.length - 1 && <button type="button" className="tenag__link" aria-label={`Move ${label(id)} later`} onClick={() => move(i, 1)}>›</button>}
          <button type="button" className="tenag__link" aria-label={`Remove grouping by ${label(id)}`} onClick={() => table.setGrouping(grouping.filter((g) => g !== id))}>✕</button>
        </span>
      ))}
      {available.length > 0 && (
        <select className="tenag__finput tenag__gpanel-add" aria-label={locale.addGroupColumn} value="" onChange={(e) => e.target.value && table.setGrouping([...grouping, e.target.value])}>
          <option value="">{locale.addGroupColumn}</option>
          {available.map((c) => <option key={c.id} value={c.id}>{label(c.id)}</option>)}
        </select>
      )}
    </div>
  );
}
