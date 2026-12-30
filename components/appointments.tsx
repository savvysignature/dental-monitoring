"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Attachments } from "@/components/attachments";
import { Booking, Modal } from "@/components/booking";
import { Avatar, Icon, type IconName } from "@/components/icon";
import { usePortal } from "@/components/portal-state";
import { appointmentStatuses, dentists, type Appointment, type AppointmentStatus } from "@/data/appointments";
import { details } from "@/data/details";
import { addDays, breakFrom, clash, breakTo, clock, closes, formatDay, opens, span } from "@/lib/clinic";

const HOUR = 100; // pixels
const hours = Array.from({ length: closes - opens + 1 }, (_, i) => opens + i);

export function Appointments({ start }: { start: number }) {
  const { appointments, today, setBooking, saveAppointment, say } = usePortal();
  const [day, setDay] = useState(start);
  const [who, setWho] = useState("");
  const [chosen, setChosen] = useState<string | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const [drag, setDrag] = useState<{ was: Appointment; start: number; dentist: string; problem: string } | null>(null);
  const grab = useRef<{ a: Appointment; x: number; y: number; hold: number } | null>(null), justMoved = useRef(false), columns = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const tick = () => { const d = new Date(); setNow(d.getHours() + d.getMinutes() / 60); };
    tick();
    const timer = setInterval(tick, 60_000);
    return () => clearInterval(timer);
  }, []);
  if (!today) return null;

  const listed = appointments.filter((a) => a.day === day);
  const staff = dentists.filter((d) => !who || d.id === who);
  const appointment = appointments.find((a) => a.id === chosen);

  // Mouse only: a finger needs the same movement to scroll. "Move to another time" does the same job for everyone.
  function follow(e: React.PointerEvent) {
    const g = grab.current;
    if (!g || (!drag && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 6)) return;
    const under = [...columns.current!.querySelectorAll<HTMLElement>(".diary-col")];
    const at = Math.max(0, under.findLastIndex((c) => e.clientX >= c.getBoundingClientRect().left)), box = under[at].getBoundingClientRect();
    const start = Math.round(((e.clientY - box.top - g.hold) / HOUR) * 4) / 4 + opens;
    const inside = Math.max(opens, Math.min(closes - g.a.length, start)), dentist = staff[at].id;
    setDrag({ was: g.a, start: inside, dentist, problem: clash(appointments, { ...g.a, start: inside, dentist }) });
  }
  function drop() {
    grab.current = null;
    if (!drag) return;
    justMoved.current = true;
    setTimeout(() => { justMoved.current = false; });
    const { was, start, dentist, problem } = drag;
    setDrag(null);
    if (problem) return say(`${was.name} was not moved. ${problem}`);
    if (start === was.start && dentist === was.dentist) return;
    saveAppointment({ ...was, start, dentist });
    say(`${was.name} moved to ${clock(start)} with ${dentists.find((d) => d.id === dentist)!.name}.`, () => saveAppointment(was));
  }

  return (
    <div className="card diary">
      <div className="diary-bar">
        <p><b>{listed.filter((a) => a.status !== "cancelled").length}</b> appointments<span>Drag a booked one to move it</span></p>
        <div className="diary-day">
          <button type="button" className="ghost" disabled={day === 0} onClick={() => setDay(0)}>Today</button>
          <button type="button" className="square" aria-label="Previous day" onClick={() => setDay(day - 1)}><Icon name="left" /></button>
          <h1>{formatDay(addDays(today, day))}</h1>
          <button type="button" className="square" aria-label="Next day" onClick={() => setDay(day + 1)}><Icon name="right" /></button>
        </div>
        <div className="diary-end">
          <select aria-label="Show diary for" value={who} onChange={(e) => setWho(e.target.value)}><option value="">Everyone</option>{dentists.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
          <button type="button" className="button" onClick={() => setBooking({})}><Icon name="add" />New appointment</button>
        </div>
      </div>
      <div className="diary-scroll" tabIndex={0} role="region" aria-label="Diary">
        <div className="diary-grid" ref={columns} onPointerMove={follow} onPointerUp={drop} onPointerCancel={() => { grab.current = null; setDrag(null); }} style={{ gridTemplateColumns: `4.5rem repeat(${staff.length}, minmax(14rem, 1fr))` }}>
          <span />
          {staff.map((d) => <div key={d.id} className="diary-head"><Avatar name={d.name} /><p><b>{d.name}</b>{d.role}, {listed.filter((a) => a.dentist === d.id && a.status !== "cancelled").length} booked</p></div>)}
          <div className="diary-hours" style={{ height: (closes - opens) * HOUR }}>{hours.slice(0, -1).map((h) => <span key={h} style={{ top: (h - opens) * HOUR }}>{clock(h)}</span>)}</div>
          {staff.map((d) => (
            <div key={d.id} className="diary-col" style={{ height: (closes - opens) * HOUR, backgroundSize: `100% ${HOUR}px` }}>
              <i className="break" style={{ top: (breakFrom - opens) * HOUR, height: (breakTo - breakFrom) * HOUR }}>Break</i>
              {listed.filter((a) => a.dentist === d.id).map((a) => (
                <button key={a.id} type="button" className={`slot ${a.status} ${drag?.was.id === a.id ? "lifted" : ""}`} style={{ top: (a.start - opens) * HOUR + 3, height: a.length * HOUR - 6 }} onPointerDown={(e) => { if (e.pointerType === "mouse" && e.button === 0 && (a.status === "booked")) { grab.current = { a, x: e.clientX, y: e.clientY, hold: e.clientY - e.currentTarget.getBoundingClientRect().top }; columns.current!.setPointerCapture(e.pointerId); } }}
                  onClick={() => { if (!justMoved.current) setChosen(a.id); }}>
                  <b>{a.name}</b><span>{span(a)}</span><em>{a.treatment}</em><small>{appointmentStatuses[a.status]}</small>
                </button>
              ))}
              {drag?.dentist === d.id && <div className={drag.problem ? "ghost-slot no" : "ghost-slot"} style={{ top: (drag.start - opens) * HOUR + 3, height: drag.was.length * HOUR - 6 }}><b>{drag.was.name}</b>{drag.problem || clock(drag.start)}</div>}
            </div>
          ))}
          {day === 0 && now !== null && now > opens && now < closes && <div className="now-line" style={{ top: `calc(4.5rem + ${(now - opens) * HOUR}px)` }}><span>{clock(now)}</span></div>}
        </div>
      </div>
      {appointment && <Details appointment={appointment} today={today} onClose={() => setChosen(null)} />}
    </div>
  );
}

const panes: { id: "habits" | "photos" | "steps"; label: string; icon: IconName }[] = [
  { id: "habits", label: "Health and habits", icon: "note" }, { id: "photos", label: "Photos", icon: "image" }, { id: "steps", label: "Next steps", icon: "calendar" },
];

function Details({ appointment: a, today, onClose }: { appointment: Appointment; today: Date; onClose: () => void }) {
  const { patients, saveAppointment } = usePortal();
  const [pane, setPane] = useState<(typeof panes)[number]["id"]>("habits");
  const [moving, setMoving] = useState(false);
  const patient = patients.find((p) => p.id === a.patientId), more = a.patientId ? details[a.patientId] : undefined;
  const dentist = dentists.find((d) => d.id === a.dentist)!;
  if (moving) return <Booking moving={a} onClose={() => setMoving(false)} />;

  return (
    <Modal title={`Appointment ${a.id}`} className={patient ? "drawer" : "drawer single"} onClose={onClose}>
      {patient && more && (
        <div className="drawer-left">
          <h2>{panes.find((p) => p.id === pane)!.label}</h2>
          <div className="drawer-pane">
            {pane === "habits" && <ol className="answers">{[...more.medical, ...more.habits].map((x) => <li key={x.q}><p>{x.q}<b>{x.a}</b></p></li>)}</ol>}
            {pane === "photos" && <Attachments patient={patient} />}
            {pane === "steps" && <ol className="track">{patient.steps.map((s) => <li key={s.what}><b>{s.what}</b><span className={`tag ${s.when.toLowerCase()}`}>{s.when}</span></li>)}</ol>}
          </div>
          <div className="drawer-rail" role="group" aria-label="Show">{panes.map((p) => <button key={p.id} type="button" aria-pressed={pane === p.id} aria-label={p.label} title={p.label} onClick={() => setPane(p.id)}><Icon name={p.icon} /></button>)}</div>
        </div>
      )}
      <div className="drawer-right">
        <div className="modal-head"><h2><span>Appointment</span> {a.id}</h2><button type="button" className="square" aria-label="Close" onClick={onClose}><Icon name="close" /></button></div>
        <div className="drawer-body">
          <div className="who">
            <Avatar name={a.name} /><p>Patient<b>{a.name}</b></p>
            <label>Status<select value={a.status} onChange={(e) => saveAppointment({ ...a, status: e.target.value as AppointmentStatus })}>{Object.entries(appointmentStatuses).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
          </div>
          <ul className="trio">
            <li><Icon name="tooth" /><p>Treatment<b>{a.treatment}</b></p></li>
            <li><Icon name="clock" /><p>Date and time<b>{formatDay(addDays(today, a.day))}, {span(a)}</b></p></li>
            <li><Icon name="person" /><p>With<b>{dentist.name}</b></p></li>
          </ul>
          {patient && more ? (
            <>
              <h3>General information</h3>
              <dl className="facts"><div><dt>Phone</dt><dd>{more.phone}</dd></div><div><dt>Email</dt><dd>{more.email}</dd></div><div><dt>Age</dt><dd>{patient.age}</dd></div><div><dt>Address</dt><dd>{more.address}</dd></div><div><dt>Current treatment</dt><dd>{patient.treatment}</dd></div><div><dt>Stage</dt><dd>{patient.stage}</dd></div></dl>
              <Link href={`/patients/${patient.id}`}>Open full record</Link>
            </>
          ) : <p className="quiet">This sample patient has no full record in the demo.</p>}
        </div>
        <div className="drawer-foot">
          <button type="button" className="ghost danger" disabled={a.status === "cancelled"} onClick={() => saveAppointment({ ...a, status: "cancelled" })}>Cancel appointment</button>
          <button type="button" className="ghost" onClick={() => setMoving(true)}>Move to another time</button>
        </div>
      </div>
    </Modal>
  );
}
