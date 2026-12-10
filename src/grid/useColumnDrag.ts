import { useEffect, useId, useRef, useState } from "react";
import { KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent, type DragMoveEvent, type DragOverEvent, type DragStartEvent } from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import type { RowData } from "@tanstack/react-table";
import type { GridTable } from "./useGrid";

interface DragState {
  activeId: string;
  overId: string | null;
  dx: number;
}

export interface SettleState {
  id: string;
  x: number;
  go: boolean;
}

const SETTLE_MS = 400;

/** Columns reordered by dragging their headers: live shifts for the body cells and a settle animation after the drop. */
export function useColumnDrag<T extends RowData>(table: GridTable<T>, opts: { dir?: "ltr" | "rtl"; animate: boolean }) {
  const { dir, animate } = opts;
  const sign = dir === "rtl" ? -1 : 1;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const dndId = useId();

  // dnd-kit's hidden live regions would sit inside role=grid; portal them to <body> after mount (SSR-safe)
  const [liveRegionHost, setLiveRegionHost] = useState<HTMLElement>();
  useEffect(() => setLiveRegionHost(document.body), []);

  const [drag, setDrag] = useState<DragState | null>(null);
  const [settle, setSettle] = useState<SettleState | null>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const frame = useRef(0);
  useEffect(() => () => {
    clearTimeout(settleTimer.current);
    cancelAnimationFrame(frame.current);
  }, []);

  const shifts: Record<string, number> = {};
  if (drag) {
    const cols = table.getVisibleLeafColumns();
    const ids = cols.map((c) => c.id);
    const from = ids.indexOf(drag.activeId);
    const to = drag.overId ? ids.indexOf(drag.overId) : from;
    shifts[drag.activeId] = drag.dx;
    if (from >= 0 && to >= 0 && from !== to) {
      // neighbours slide into the gap, opposite to the drag direction
      const width = cols[from]?.getSize() ?? 0;
      const [lo, hi, delta] = from < to ? [from + 1, to, -width * sign] : [to, from - 1, width * sign];
      for (let i = lo; i <= hi; i++) shifts[ids[i]!] = delta;
    }
  }

  /** The dragged column's body cells glide from where they were released to their new slot. */
  const settleFrom = (id: string, dx: number, displaced: number) => {
    const x = dx - displaced * sign;
    if (!animate || Math.abs(x) < 1) return;
    setSettle({ id, x, go: false });
    frame.current = requestAnimationFrame(() => {
      frame.current = requestAnimationFrame(() => setSettle({ id, x: 0, go: true }));
    });
    clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => setSettle(null), SETTLE_MS);
  };

  /** After a mouse drag the library puts focus back on the header's keyboard handle; let it go so no focus ring lingers. */
  const releaseHandle = (e: Event | null | undefined) => {
    if (e?.type !== "pointerdown") return;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const el = document.activeElement as HTMLElement | null;
      if (el?.classList.contains("tenag__grip")) el.blur();
    }));
  };

  const onDragEnd = ({ active, over, activatorEvent }: DragEndEvent) => {
    releaseHandle(activatorEvent);
    const releasedDx = drag?.dx ?? 0;
    setDrag(null);
    if (!over || active.id === over.id) return;
    const activeId = String(active.id);
    const overId = String(over.id);

    const allIds = table.getAllLeafColumns().map((c) => c.id);
    const from = allIds.indexOf(activeId);
    const to = allIds.indexOf(overId);
    if (from < 0 || to < 0) return;

    const visible = table.getVisibleLeafColumns();
    const visibleIds = visible.map((c) => c.id);
    const vFrom = visibleIds.indexOf(activeId);
    const vTo = visibleIds.indexOf(overId);
    if (vFrom >= 0 && vTo >= 0) {
      const crossed = vFrom < vTo ? visible.slice(vFrom + 1, vTo + 1) : visible.slice(vTo, vFrom);
      const width = crossed.reduce((sum, c) => sum + c.getSize(), 0);
      settleFrom(activeId, releasedDx, vFrom < vTo ? width : -width);
    }

    const next = allIds.slice();
    next.splice(to, 0, next.splice(from, 1)[0]!);
    table.setColumnOrder(next);
  };

  return {
    sensors,
    dndId,
    accessibility: { container: liveRegionHost },
    drag,
    settle,
    shifts,
    onDragStart: ({ active }: DragStartEvent) => setDrag({ activeId: String(active.id), overId: null, dx: 0 }),
    onDragMove: ({ delta }: DragMoveEvent) => setDrag((d) => (d ? { ...d, dx: delta.x } : d)),
    onDragOver: ({ over }: DragOverEvent) => setDrag((d) => (d ? { ...d, overId: over ? String(over.id) : null } : d)),
    onDragEnd,
    onDragCancel: () => setDrag(null),
  };
}
