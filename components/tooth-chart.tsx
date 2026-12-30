"use client";

import { useState } from "react";
import { Icon } from "@/components/icon";
import { Segments } from "@/components/mouth-3d";
import type { Patient } from "@/data/patients";
import { toothPicture } from "@/lib/samples";
import { lowerRow, statusLabels, toothName, toUniversal, upperRow, type ToothStatus } from "@/lib/teeth";

/** The five surfaces of a tooth from above, as dentists draw them: four sides around the biting surface. */
function Surfaces({ status }: { status: ToothStatus }) {
  return (
    <svg className={`surfaces ${status}`} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M2 2h20l-6 6H8zM22 2v20l-6-6V8zM22 22H2l6-6h8zM2 22V2l6 6v8z" /><rect x="8" y="8" width="8" height="8" />
      {status === "missing" && <path className="cross" d="M3 3l18 18M21 3L3 21" />}
    </svg>
  );
}

export function ToothChart({ patient, onShow }: { patient: Patient; onShow: (tab: "model" | "xrays", fdi: number) => void }) {
  const { teeth } = patient;
  const recorded = [...upperRow, ...lowerRow].filter((fdi) => teeth[fdi]);
  const [selected, setSelected] = useState(recorded.find((fdi) => ["broken", "attention"].includes(teeth[fdi].status)) ?? recorded[0] ?? 11);
  const [system, setSystem] = useState<"fdi" | "us">("fdi");
  const number = (fdi: number) => (system === "us" ? toUniversal(fdi) : fdi);
  const statusOf = (fdi: number) => teeth[fdi]?.status ?? "healthy";
  const wisdom = selected % 10 === 8;

  const row = (list: number[], lower: boolean) => (
    <div className={lower ? "teeth-row lower" : "teeth-row"} role="group" aria-label={lower ? "Lower teeth" : "Upper teeth"}>
      {list.map((fdi) => (
        <button key={fdi} type="button" className={statusOf(fdi)} aria-pressed={selected === fdi} aria-label={`${number(fdi)}, ${toothName(fdi)}, ${statusLabels[statusOf(fdi)]}`} onClick={() => setSelected(fdi)}>
          <img src={toothPicture(fdi, statusOf(fdi) === "broken")} alt="" width="189" height="434" decoding="async" />
          <Surfaces status={statusOf(fdi)} /><b>{number(fdi)}</b>
        </button>
      ))}
    </div>
  );

  return (
    <div className="tooth-chart">
      <div className="tile">
        <div className="card-head">
          <h2><Icon name="tooth" />Tooth chart</h2>
          <Segments label="Tooth numbering" value={system} onChange={setSystem} options={[{ id: "fdi", label: "FDI, 11 to 48" }, { id: "us", label: "US, 1 to 32" }]} />
        </div>
        <div className="teeth-scroll" tabIndex={0} role="region" aria-label="Teeth">
          <div><p className="sides"><span>Patient’s right</span><span>Patient’s left</span></p>{row(upperRow, false)}{row(lowerRow, true)}</div>
        </div>
        <ul className="chart-key">{(Object.keys(statusLabels) as ToothStatus[]).map((s) => <li key={s}><Surfaces status={s} />{statusLabels[s]}</li>)}</ul>
      </div>

      <div className="chart-foot">
        <section className="tile chosen-tooth" aria-live="polite">
          <img src={toothPicture(selected, statusOf(selected) === "broken")} alt="" width="189" height="434" className={statusOf(selected)} />
          <div>
            <h2><b>{number(selected)}</b>{toothName(selected)}</h2>
            <span className={`tag ${statusOf(selected)}`}>{statusLabels[statusOf(selected)]}</span>
            <p>{teeth[selected]?.note ?? "Nothing has been noted for this tooth."}</p>
            <div className="record-actions">
              {/* The 3D model has no wisdom teeth. */}
              {!wisdom && statusOf(selected) !== "missing" && <button type="button" className="button" onClick={() => onShow("model", selected)}><Icon name="cube" />See in 3D</button>}
              <button type="button" className="ghost" onClick={() => onShow("xrays", selected)}><Icon name="xray" />X-rays</button>
            </div>
          </div>
        </section>
        <section className="tile">
          <h2><Icon name="note" />Recorded teeth</h2>
          {recorded.length === 0 ? <p className="quiet">Nothing is recorded yet.</p> : (
            <ul className="finds">{recorded.map((fdi) => <li key={fdi}><button type="button" aria-pressed={selected === fdi} onClick={() => setSelected(fdi)}><b className={teeth[fdi].status}>{number(fdi)}</b><span><strong>{teeth[fdi].label ?? (teeth[fdi].status === "healthy" ? "Checked" : statusLabels[teeth[fdi].status])}</strong>{toothName(fdi)}</span></button></li>)}</ul>
          )}
        </section>
      </div>
    </div>
  );
}
