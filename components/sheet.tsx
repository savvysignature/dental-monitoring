"use client";

import { useEffect, useRef } from "react";
import { Icon } from "@/components/icon";

/**
 * A panel at the side of the screen, or a sheet from the bottom on phones.
 * It is a real dialog, so focus stays inside and Escape closes it.
 */
export function Sheet({ title, note, onClose, foot, children }: { title: string; note?: React.ReactNode; onClose: () => void; foot?: React.ReactNode; children: React.ReactNode }) {
  const box = useRef<HTMLDialogElement>(null), from = useRef<number | null>(null);
  useEffect(() => { const d = box.current!; d.showModal(); return () => d.close(); }, []);
  const pull = (y: number) => { box.current!.style.translate = y > 0 ? `0 ${y}px` : ""; };

  return (
    <dialog ref={box} className="sheet" aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div>
        {/* On phones the top of the sheet can be pulled down to close it. */}
        <header onPointerDown={(e) => { if (e.pointerType === "touch" && !(e.target as HTMLElement).closest("button")) { from.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); } }}
          onPointerMove={(e) => { if (from.current !== null) pull(e.clientY - from.current); }}
          onPointerUp={(e) => { if (from.current === null) return; const far = e.clientY - from.current; from.current = null; if (far > 90) onClose(); else pull(0); }}
          onPointerCancel={() => { from.current = null; pull(0); }}>
          <div><h2>{title}</h2>{note}</div>
          <button type="button" className="square" aria-label="Close" onClick={onClose}><Icon name="close" /></button>
        </header>
        <div className="sheet-body">{children}</div>
        {foot && <footer>{foot}</footer>}
      </div>
    </dialog>
  );
}
