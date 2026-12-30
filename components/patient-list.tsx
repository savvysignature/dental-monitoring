"use client";

import Link from "next/link";
import { useState } from "react";
import { AddPatient } from "@/components/add-patient";
import { useGlide } from "@/components/glide";
import { Avatar, Icon } from "@/components/icon";
import { usePortal } from "@/components/portal-state";
import { patientStatuses, type PatientStatus } from "@/data/patients";
import { progress } from "@/lib/clinic";

export function PatientList({ query }: { query: string }) {
  const { patients, setBooking } = usePortal();
  const [search, setSearch] = useState(query);
  const [status, setStatus] = useState<PatientStatus | "crowns" | null>(null);
  const [adding, setAdding] = useState(false);
  const pills = useGlide<HTMLDivElement>(`${status}${search}`);
  const named = patients.filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase()));
  const crowns = named.filter((p) => Object.values(p.teeth).some((t) => t.status === "broken" || t.status === "crown"));
  const found = status === "crowns" ? crowns : named.filter((p) => !status || p.status === status);

  return (
    <div className="card list">
      <div className="card-head">
        <div><h1>All patients</h1><p role="status">{found.length} of {patients.length} shown</p></div>
        <label className="search"><Icon name="search" /><input type="search" aria-label="Search by name" placeholder="Name" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
        <button type="button" className="button" onClick={() => setAdding(true)}><Icon name="add" />Add patient</button>
      </div>
      <div className="pills glide" role="group" aria-label="Status" ref={pills}>
        <button type="button" aria-pressed={!status} onClick={() => setStatus(null)}>All</button>
        <button type="button" aria-pressed={status === "crowns"} onClick={() => setStatus("crowns")}>Broken teeth and caps {crowns.length}</button>
        {patientStatuses.map((s) => { const count = named.filter((p) => p.status === s.id).length; return count > 0 || status === s.id ? <button key={s.id} type="button" aria-pressed={status === s.id} onClick={() => setStatus(s.id)}>{s.label} {count}</button> : null; })}
      </div>
      {found.length ? (
        <table>
          <thead><tr><th>Patient</th><th>Treatment</th><th>Last scan</th><th>Next scan</th><th>Status</th><th><span className="sr">Quick links</span></th></tr></thead>
          <tbody>
            {found.map((p) => (
              <tr key={p.id} className={p.status}>
                <td><Avatar name={p.name} /><div><Link href={`/patients/${p.id}`}>{p.name}</Link>{p.reason}</div></td>
                <td data-label="Treatment">{p.treatment}<small>{p.stage}</small>{progress(p.stage) !== null && <div className="bar"><i style={{ width: `${progress(p.stage)! * 100}%` }} /></div>}</td><td data-label="Last scan">{p.lastScan}</td><td data-label="Next scan">{p.nextScan}</td>
                <td><span className="status">{patientStatuses.find((s) => s.id === p.status)?.label}</span></td>
                <td className="quick"><Link href={`/patients/${p.id}?tab=model`} aria-label={`3D model of ${p.name}`} title="3D model"><Icon name="cube" /></Link><Link href={`/xrays?patient=${p.id}`} aria-label={`X-rays of ${p.name}`} title="X-rays"><Icon name="xray" /></Link><button type="button" aria-label={`New appointment for ${p.name}`} title="New appointment" onClick={() => setBooking({ patientId: p.id })}><Icon name="calendar" /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p className="quiet">No patients match. Try a shorter name or choose “All”.</p>}
      {adding && <AddPatient onClose={() => setAdding(false)} />}
    </div>
  );
}
