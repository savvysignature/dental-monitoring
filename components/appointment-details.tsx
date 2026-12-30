"use client";

import Link from "next/link";
import { useState } from "react";
import { Attachments } from "@/components/attachments";
import { Booking } from "@/components/booking";
import { Avatar, Icon } from "@/components/icon";
import { Segments } from "@/components/mouth-3d";
import { usePortal } from "@/components/portal-state";
import { Sheet } from "@/components/sheet";
import { appointmentStatuses, dentists, type Appointment } from "@/data/appointments";
import { details } from "@/data/details";
import { addDays, formatDay, span } from "@/lib/clinic";

type Pane = "about" | "health" | "photos" | "steps";

export function AppointmentDetails({ appointment: a, today, onClose }: { appointment: Appointment; today: Date; onClose: () => void }) {
  const { patients, saveAppointment, say } = usePortal();
  const [pane, setPane] = useState<Pane>("about");
  const [form, setForm] = useState<"move" | "again" | null>(null);
  const patient = patients.find((p) => p.id === a.patientId), more = a.patientId ? details[a.patientId] : undefined;
  const dentist = dentists.find((d) => d.id === a.dentist)!;
  if (form) return <Booking from={a} moving={form === "move"} onClose={() => { setForm(null); if (form === "again") onClose(); }} />;

  const set = (status: Appointment["status"], text: string) => { saveAppointment({ ...a, status }); say(text, () => saveAppointment(a)); };
  // One clear next action, which depends on where the appointment has got to.
  const [label, act] =
    a.status === "inchair" ? ["Finish appointment", () => set("finished", `${a.name}’s appointment is finished.`)]
    : a.status === "finished" ? ["Book next visit", () => setForm("again")]
    : a.status === "cancelled" ? ["Book again", () => setForm("move")]
    : a.day === 0 ? ["Check in", () => set("inchair", `${a.name} is checked in.`)]
    : ["Move appointment", () => setForm("move")];

  return (
    <Sheet title={a.treatment} onClose={onClose} note={<p className={a.status}><span className="status">{appointmentStatuses[a.status]}</span>{a.id.startsWith("A-") && a.id}</p>}
      foot={<button type="button" className="button wide" onClick={act as () => void}>{label as string}</button>}>
      <div className="who"><Avatar name={a.name} /><p>Patient<b>{a.name}</b></p>{more && <a className="square" href={`tel:${more.phone.replace(" ", "")}`} aria-label={`Call ${a.name}`} title="Call"><Icon name="phone" /></a>}{patient && <Link className="square" href={`/patients/${patient.id}`} aria-label={`Open ${a.name}’s record`} title="Open record"><Icon name="person" /></Link>}</div>
      <ul className="when-list">
        <li><Icon name="calendar" /><p>Day<b>{a.day === 0 ? "Today, " : ""}{formatDay(addDays(today, a.day))}</b></p></li>
        <li><Icon name="clock" /><p>Time<b>{span(a)}</b></p></li>
        <li><Icon name="tooth" /><p>{dentist.role}<b>{dentist.name}</b></p></li>
      </ul>
      {(a.status === "booked" || a.status === "inchair") && (
        <div className="small-acts">
          {a.day === 0 && <button type="button" className="ghost" onClick={() => setForm("move")}><Icon name="calendar" />Move</button>}
          <button type="button" className="ghost danger" onClick={() => set("cancelled", `${a.name}’s appointment is cancelled.`)}><Icon name="close" />Cancel appointment</button>
        </div>
      )}

      {patient && more ? (
        <>
          <Segments label="Show" value={pane} onChange={setPane} options={[{ id: "about", label: "Details" }, { id: "health", label: "Health" }, { id: "photos", label: "Photos" }, { id: "steps", label: "Next steps" }]} />
          {pane === "about" && <dl className="facts"><div><dt>Phone</dt><dd>{more.phone}</dd></div><div><dt>Age</dt><dd>{patient.age}</dd></div><div><dt>Email</dt><dd>{more.email}</dd></div><div><dt>Address</dt><dd>{more.address}</dd></div><div><dt>Current treatment</dt><dd>{patient.treatment}</dd></div><div><dt>Stage</dt><dd>{patient.stage}</dd></div><div className="full"><dt>Note</dt><dd>{more.note}</dd></div></dl>}
          {pane === "health" && <dl className="facts">{[...more.medical, ...more.habits].map((x) => <div key={x.q}><dt>{x.q}</dt><dd>{x.a}</dd></div>)}</dl>}
          {pane === "photos" && <Attachments patient={patient} />}
          {pane === "steps" && <ol className="track">{patient.steps.map((s) => <li key={s.what}><b>{s.what}</b><span className={`tag ${s.when.toLowerCase()}`}>{s.when}</span></li>)}</ol>}
        </>
      ) : <p className="quiet">This sample patient has no full record in the demo.</p>}
    </Sheet>
  );
}
