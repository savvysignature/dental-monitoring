"use client";

import { useState } from "react";
import { Tooth } from "@/components/arch";
import { placedTeeth, statusLabels, toothName, toUniversal, type ToothRecord, type ToothStatus } from "@/lib/teeth";

export function ToothChart({ teeth }: { teeth: Record<number, ToothRecord> }) {
  const recorded = placedTeeth.filter((t) => teeth[t.fdi]).map((t) => t.fdi);
  const [selected, setSelected] = useState(recorded.find((fdi) => ["broken", "attention"].includes(teeth[fdi].status)) ?? recorded[0] ?? 11);
  const [us, setUs] = useState(false);
  const number = (fdi: number) => (us ? toUniversal(fdi) : fdi);
  const statusOf = (fdi: number) => teeth[fdi]?.status ?? "healthy";

  return (
    <div className="chart">
      <div>
        <fieldset className="choice">
          <legend>Tooth numbering</legend>
          <label><input type="radio" name="numbering" checked={!us} onChange={() => setUs(false)} /> FDI (11 to 48)</label>
          <label><input type="radio" name="numbering" checked={us} onChange={() => setUs(true)} /> US (1 to 32)</label>
        </fieldset>
        <svg className="arch-full" viewBox="0 0 350 430" role="group" aria-label="Tooth chart">
          <text x="175" y="150" className="jaw">Upper</text>
          <text x="175" y="290" className="jaw">Lower</text>
          <text x="112" y="219" className="side">Patient’s right</text>
          <text x="238" y="219" className="side">Patient’s left</text>
          {placedTeeth.map((t) => (
            <g
              key={t.fdi}
              role="button"
              tabIndex={0}
              className="tooth-button"
              aria-pressed={selected === t.fdi}
              aria-label={`${number(t.fdi)}, ${toothName(t.fdi)}, ${statusLabels[statusOf(t.fdi)]}`}
              onClick={() => setSelected(t.fdi)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelected(t.fdi);
                }
              }}
            >
              <Tooth tooth={t} status={statusOf(t.fdi)} />
              <text x={t.labelX} y={t.labelY}>{number(t.fdi)}</text>
            </g>
          ))}
        </svg>
      </div>

      <div className="chart-side">
        <div aria-live="polite" className="tooth-detail">
          <h3><span>{number(selected)}</span> {toothName(selected)}</h3>
          <p><strong>{statusLabels[statusOf(selected)]}</strong></p>
          {teeth[selected] && <p>{teeth[selected].note}</p>}
        </div>
        <h4>Key</h4>
        <ul className="key">
          {(Object.keys(statusLabels) as ToothStatus[]).map((s) => (
            <li key={s}>
              <svg viewBox="-13 -13 26 26" aria-hidden="true">
                <g className={`tooth ${s}`}><rect x="-11" y="-11" width="22" height="22" rx="7" /><path d="M-5 0H5" /></g>
              </svg>
              {statusLabels[s]}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
