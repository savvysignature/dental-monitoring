"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";

type Point = { x: number; y: number };
const MAX = 8;

/** Drag to move, scroll or pinch to zoom, for a sheet centred inside a stage. */
export function usePanZoom() {
  const stage = useRef<HTMLDivElement>(null), sheet = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ zoom: 1, x: 0, y: 0 });
  const [held, setHeld] = useState(false);
  const fingers = useRef(new Map<number, Point>()), moved = useRef(0);

  /** Keeps at least a third of the sheet in sight, so it can be moved freely but never lost. */
  const hold = (v: typeof view) => {
    const room = stage.current, s = sheet.current;
    if (!room || !s) return v;
    const far = (inner: number, outer: number) => (inner * v.zoom + outer) / 2 - Math.min(inner * v.zoom, outer) / 3;
    const [mx, my] = [far(s.offsetWidth, room.clientWidth), far(s.offsetHeight, room.clientHeight)];
    return { ...v, x: Math.max(-mx, Math.min(mx, v.x)), y: Math.max(-my, Math.min(my, v.y)) };
  };
  /** Zooms about a point on the screen, or the middle, so what is under the pointer stays there. */
  const zoomBy = (factor: number, at?: Point) => setView((v) => {
    const zoom = Math.max(0.6, Math.min(MAX, v.zoom * factor)), box = stage.current!.getBoundingClientRect(), k = zoom / v.zoom;
    const from = at ? { x: at.x - box.left - box.width / 2, y: at.y - box.top - box.height / 2 } : { x: 0, y: 0 };
    return hold({ zoom, x: from.x - (from.x - v.x) * k, y: from.y - (from.y - v.y) * k });
  });
  /** Brings a spot on the sheet, given as shares of its width and height, to the middle. */
  const lookAt = (spot: Point, zoom: number) => { const s = sheet.current; if (s) setView(hold({ zoom, x: (0.5 - spot.x) * s.offsetWidth * zoom, y: (0.5 - spot.y) * s.offsetHeight * zoom })); };

  const zoomRef = useRef(zoomBy);
  useEffect(() => { zoomRef.current = zoomBy; });
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    // React's own wheel handler cannot stop the page from scrolling.
    const wheel = (e: WheelEvent) => { e.preventDefault(); zoomRef.current(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0022)), { x: e.clientX, y: e.clientY }); };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);

  const release = (e: PointerEvent) => { fingers.current.delete(e.pointerId); if (!fingers.current.size) setHeld(false); };
  return {
    stage, sheet, zoom: view.zoom, held, zoomBy, lookAt,
    reset: () => setView({ zoom: 1, x: 0, y: 0 }),
    /** True when the pointer has just dragged, so a click should not also count. */
    dragged: () => moved.current > 5,
    style: { transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` },
    on: {
      onPointerDown: (e: PointerEvent) => {
        if (e.button || (e.target as HTMLElement).closest("button:not([data-through]), input, label, [role=slider]")) return;
        if (!fingers.current.size) moved.current = 0;
        fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        setHeld(true);
      },
      onPointerMove: (e: PointerEvent) => {
        const was = fingers.current.get(e.pointerId);
        if (!was) return;
        const now = { x: e.clientX, y: e.clientY }, others = [...fingers.current].filter(([id]) => id !== e.pointerId).map(([, p]) => p);
        moved.current += Math.hypot(now.x - was.x, now.y - was.y);
        // Taking hold only after a real movement leaves plain clicks alone.
        if (moved.current > 5 && !e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
        fingers.current.set(e.pointerId, now);
        if (others.length) {
          const gap = (p: Point) => Math.hypot(p.x - others[0].x, p.y - others[0].y);
          zoomBy(gap(now) / (gap(was) || 1), { x: (now.x + others[0].x) / 2, y: (now.y + others[0].y) / 2 });
        } else setView((v) => hold({ ...v, x: v.x + now.x - was.x, y: v.y + now.y - was.y }));
      },
      onPointerUp: release, onPointerCancel: release,
    },
  };
}
