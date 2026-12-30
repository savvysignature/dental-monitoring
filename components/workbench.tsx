"use client";

import { Avatar, Icon } from "@/components/icon";
import type { usePanZoom } from "@/components/pan-zoom";
import { patientStatuses, type Patient } from "@/data/patients";

/** The row of patients above a workspace. */
export function PatientStrip({ patients, id, onPick, label, children }: { patients: Patient[]; id: string; onPick: (id: string) => void; label: string; children?: React.ReactNode }) {
  return (
    <div className="card strip">
      <div className="strip-people" role="group" aria-label={label}>
        {patients.map((p) => (
          <button key={p.id} type="button" className={p.status} aria-pressed={p.id === id} onClick={() => onPick(p.id)}>
            <Avatar name={p.name} /><span><b>{p.name}</b>{p.stage}</span><i title={patientStatuses.find((s) => s.id === p.status)?.label}><span className="sr">{patientStatuses.find((s) => s.id === p.status)?.label}</span></i>
          </button>
        ))}
      </div>
      {children}
    </div>
  );
}

/** Zoom buttons that float on an image. */
export function ZoomKeys({ pz }: { pz: ReturnType<typeof usePanZoom> }) {
  return (
    <div className="float zoom-keys" role="group" aria-label="Zoom">
      <button type="button" aria-label="Zoom out" title="Zoom out" onClick={() => pz.zoomBy(1 / 1.4)}><Icon name="minus" /></button>
      <button type="button" aria-label={`Zoom is ${Math.round(pz.zoom * 100)}%. Fit to screen`} title="Fit to screen" onClick={pz.reset}>{Math.round(pz.zoom * 100)}%</button>
      <button type="button" aria-label="Zoom in" title="Zoom in" onClick={() => pz.zoomBy(1.4)}><Icon name="plus" /></button>
    </div>
  );
}
