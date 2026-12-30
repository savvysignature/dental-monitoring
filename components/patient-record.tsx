"use client";

import Link from "next/link";
import { useState, type KeyboardEvent } from "react";
import { Assistant } from "@/components/assistant";
import { Attachments, Note } from "@/components/attachments";
import { useGlide } from "@/components/glide";
import { Avatar, Icon, type IconName } from "@/components/icon";
import { Mouth3D } from "@/components/mouth-3d";
import { usePortal } from "@/components/portal-state";
import { ToothChart } from "@/components/tooth-chart";
import { XrayViewer } from "@/components/xray-viewer";
import { appointmentStatuses, dentists } from "@/data/appointments";
import { details, type QA } from "@/data/details";
import { patientStatuses } from "@/data/patients";
import type { Command } from "@/lib/assistant";
import { addDays, formatDay, progress, span } from "@/lib/clinic";

const tabs = [
  { id: "information", label: "Patient information" }, { id: "appointments", label: "Appointments" }, { id: "treatment", label: "Next treatment" },
  { id: "model", label: "3D model" }, { id: "xrays", label: "X-rays" }, { id: "chart", label: "Tooth chart" },
];

const Facts = ({ title, icon, list }: { title: string; icon: IconName; list: QA[] }) => (
  <section className="tile"><h2><Icon name={icon} />{title}</h2><dl className="facts">{list.map((x) => <div key={x.q}><dt>{x.q}</dt><dd>{x.a}</dd></div>)}</dl></section>
);

export function PatientRecord({ id, start }: { id: string; start?: string }) {
  const { patients, appointments, today, setBooking } = usePortal();
  const patient = patients.find((p) => p.id === id)!, more = details[id];
  const [tab, setTab] = useState(Math.max(0, tabs.findIndex((t) => t.id === start)));
  const [tooth, setTooth] = useState(0);
  const [command, setCommand] = useState<Command>();
  const visits = appointments.filter((a) => a.patientId === id).sort((a, b) => b.day - a.day || b.start - a.start);
  const shown = tabs[tab].id, part = progress(patient.stage);
  const strip = useGlide<HTMLDivElement>(tab);

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const next = (tab + step + tabs.length) % tabs.length;
    setTab(next);
    (e.currentTarget.children[next] as HTMLElement).focus();
  }

  return (
    <div className="card record">
      <nav className="crumbs" aria-label="You are here"><Link href="/patients">Patients</Link><Icon name="right" /><span aria-current="page">{patient.name}</span></nav>
      <div className={`record-head ${patient.status}`}>
        <Avatar name={patient.name} />
        <div><h1>{patient.name}<span className="status">{patientStatuses.find((s) => s.id === patient.status)?.label}</span></h1><div className="note-box"><Icon name="note" /><Note id={id} empty="Add a note" label={`Note about ${patient.name}`} /></div></div>
        <div className="course">
          {part !== null && <svg viewBox="0 0 64 64" role="img" aria-label={`${Math.round(part * 100)}% through treatment`}><circle cx="32" cy="32" r="27" pathLength="100" /><circle cx="32" cy="32" r="27" pathLength="100" strokeDasharray={`${part * 100} 100`} /><text x="32" y="33">{Math.round(part * 100)}%</text></svg>}
          <p>{patient.treatment}<b>{patient.stage}</b></p>
        </div>
        <div className="record-actions">
          {(patient.status === "urgent" || patient.status === "review") && <Link className="ghost" href={`/review?patient=${id}`}>Review scan</Link>}
          <button type="button" className="button" onClick={() => setBooking({ patientId: id })}>Create appointment</button>
        </div>
      </div>
      <div role="tablist" aria-label="Patient record" className="tabs glide" ref={strip} onKeyDown={onKeyDown}>
        {tabs.map((t, i) => <button key={t.id} role="tab" id={`tab-${t.id}`} aria-selected={tab === i} aria-controls="tab-panel" tabIndex={tab === i ? 0 : -1} onClick={() => setTab(i)}>{t.label}</button>)}
      </div>
      <div role="tabpanel" id="tab-panel" aria-labelledby={`tab-${shown}`} className="record-body">
        {shown === "information" && (
          <div className="tiles">
            <Facts title="General information" icon="person" list={[{ q: "Age", a: String(patient.age) }, { q: "Phone", a: more.phone }, { q: "Email", a: more.email }, { q: "Address", a: more.address }, { q: "Treatment", a: `${patient.treatment}, ${patient.stage.toLowerCase()}` }, { q: "Next scan", a: patient.nextScan }]} />
            <Facts title="Medical information" icon="clinic" list={more.medical} />
            <Facts title="Oral hygiene habits" icon="tooth" list={more.habits} />
            <section className="tile wide-tile"><h2><Icon name="image" />Photos<span>{patient.lastScan}</span></h2><Attachments patient={patient} /></section>
          </div>
        )}
        {shown === "appointments" && (
          <section className="tile"><h2><Icon name="calendar" />Appointments</h2>
            {visits.length === 0 && <p className="quiet">No appointments yet. Use “Create appointment” to book one.</p>}
            <ol className="visits">{today && visits.map((a) => (
              <li key={a.id} className={a.status}><p className="visit-day"><b>{formatDay(addDays(today, a.day))}</b>{span(a)}</p><p><b>{a.treatment}</b>{dentists.find((d) => d.id === a.dentist)?.name}</p><span className="status">{appointmentStatuses[a.status]}</span></li>
            ))}</ol>
          </section>
        )}
        {shown === "treatment" && (
          <div className="halves">
            <section className="tile"><h2><Icon name="calendar" />Next steps</h2><ol className="track">{patient.steps.map((s) => <li key={s.what}><b>{s.what}</b><span className={`tag ${s.when.toLowerCase()}`}>{s.when}</span></li>)}</ol></section>
            <section className="tile"><h2><Icon name="clock" />History</h2><ol className="track past">{patient.timeline.map((t) => <li key={t.when + t.what}><span>{t.when}</span><b>{t.what}</b></li>)}</ol></section>
          </div>
        )}
        {shown === "model" && <div className="with-side"><Mouth3D teeth={patient.teeth} selected={tooth} onSelect={setTooth} command={command} /><Assistant patient={patient} onCommand={(c) => setCommand({ ...c })} /></div>}
        {shown === "xrays" && <XrayViewer patient={patient} />}
        {shown === "chart" && <ToothChart patient={patient} onShow={(next, fdi) => { setTooth(fdi); if (next === "model") setCommand({ tooth: fdi }); setTab(tabs.findIndex((t) => t.id === next)); }} />}
      </div>
    </div>
  );
}
