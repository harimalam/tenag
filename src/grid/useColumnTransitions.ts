import { useEffect, useRef, useState } from "react";
import type { RowData } from "@tanstack/react-table";
import type { GridTable } from "./useGrid";

const ENTER_MS = 300;

/**
 * Column animations: ids of columns that just became visible (they fade in), and whether widths are changing
 * (chooser, auto-size, pinning), in which case they glide. Never animates while the user drags a resize handle.
 */
export function useColumnTransitions<T extends RowData>(table: GridTable<T>, animate: boolean) {
  const visibleKey = table.getVisibleLeafColumns().map((c) => c.id).join("|");
  const sizingKey = JSON.stringify(table.state.columnSizing);
  const resizing = table.getAllLeafColumns().some((c) => c.getIsResizing());

  const [entering, setEntering] = useState<ReadonlySet<string>>(new Set());
  const [settling, setSettling] = useState(false);
  const previousVisible = useRef<string[] | null>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const enterTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const firstSizing = useRef(true);

  useEffect(() => {
    const ids = visibleKey.split("|");
    const before = previousVisible.current;
    previousVisible.current = ids;
    if (!animate || !before) return;
    const added = ids.filter((id) => !before.includes(id));
    if (added.length && added.length < ids.length) {
      setEntering(new Set(added));
      clearTimeout(enterTimer.current);
      enterTimer.current = setTimeout(() => setEntering(new Set()), ENTER_MS);
    }
  }, [visibleKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (firstSizing.current) {
      firstSizing.current = false;
      return;
    }
    if (!animate || resizing) return;
    setSettling(true);
    clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => setSettling(false), ENTER_MS);
  }, [sizingKey, visibleKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => {
    clearTimeout(enterTimer.current);
    clearTimeout(settleTimer.current);
  }, []);

  return { entering, settling };
}
