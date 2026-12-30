"use client";

import Link from "next/link";
import { useState } from "react";
import { usePortal } from "@/components/portal-state";
import { PatientStrip } from "@/components/workbench";
import { XrayViewer } from "@/components/xray-viewer";

export function XrayPage({ start }: { start?: string }) {
  const { patients } = usePortal();
  const [id, setId] = useState(patients.some((p) => p.id === start) ? start! : "lina-moreau");
  const patient = patients.find((p) => p.id === id)!;
  return (
    <div className="bench">
      <h1 className="sr">X-rays of {patient.name}</h1>
      <PatientStrip patients={patients} id={id} onPick={setId} label="Patient"><Link className="ghost" href={`/patients/${id}`}>Open record</Link></PatientStrip>
      <div className="card lightbox-card"><XrayViewer key={id} patient={patient} /></div>
    </div>
  );
}
