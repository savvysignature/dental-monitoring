"use client";

import { useState } from "react";
import { Avatar, Icon } from "@/components/icon";
import { usePortal } from "@/components/portal-state";
import { Sheet } from "@/components/sheet";
import { dentists, treatments, type Appointment } from "@/data/appointments";
import { addDays, breakFrom, breakTo, clash, clock, closes, formatDay, opens } from "@/lib/clinic";

const times = Array.from({ length: (closes - opens) * 2 }, (_, i) => opens + i / 2);

/** Books a new appointment. "from" copies one, and "moving" changes its time instead of adding another. */
export function Booking({ patientId, from, moving = false, onClose }: { patientId?: string; from?: Appointment; moving?: boolean; onClose: () => void }) {
  const { patients, appointments, saveAppointment, today } = usePortal();
  const [who, setWho] = useState(from?.patientId ?? patientId ?? patients[0].id);
  const [treatment, setTreatment] = useState(from?.treatment ?? treatments[0]);
  const [dentist, setDentist] = useState(from?.dentist ?? dentists[0].id);
  const [day, setDay] = useState<number | null>(from && moving && from.day >= 0 ? from.day : null);
  const [start, setStart] = useState(from?.start ?? opens);
  const [saved, setSaved] = useState<Appointment | null>(null);
  if (!today) return null;

  const days = Array.from({ length: 21 }, (_, d) => d).filter((d) => addDays(today, d).getDay() !== 0 || d === day);
  const on = day ?? days.find((d) => d > 0)!;
  const draft: Appointment = {
    id: moving && from ? from.id : `N-${appointments.length + 1}`, patientId: from ? from.patientId : who, name: from?.name ?? patients.find((p) => p.id === who)!.name,
    treatment, dentist, day: on, start, length: from?.length ?? 0.5, status: "booked",
  };
  const offered = moving && from && !times.includes(from.start) ? [...times, from.start].sort((a, b) => a - b) : times;
  const free = offered.filter((t) => !clash(appointments, { ...draft, start: t }));
  const at = free.includes(start) ? start : free[0];
  const person = dentists.find((d) => d.id === dentist)!;
  const title = moving ? "Move appointment" : "New appointment";

  if (saved) {
    return (
      <Sheet title={title} onClose={onClose} foot={<button type="button" className="button wide" onClick={onClose}>Done</button>}>
        <div className="booked" role="status">
          <span><Icon name="check" /></span>
          <h3>{moving ? "Appointment moved" : "Appointment booked"}</h3>
          <p>{saved.name}, {saved.treatment.toLowerCase()} with {person.name} on {formatDay(addDays(today, saved.day))} at {clock(saved.start)}.</p>
        </div>
      </Sheet>
    );
  }
  const book = () => { const done = { ...draft, start: at }; saveAppointment(done); setSaved(done); };

  return (
    <Sheet title={title} onClose={onClose}
      foot={<><p>{at === undefined ? "Choose another day" : <><b>{formatDay(addDays(today, on))}, {clock(at)}</b>{person.name}</>}</p><button type="button" className="button" disabled={at === undefined} onClick={book}>{moving ? "Move here" : "Book appointment"}</button></>}>
      <div className="fields">
        {from ? <div className="who"><Avatar name={from.name} /><p>Patient<b>{from.name}</b></p></div>
          : <label>Patient<select value={who} onChange={(e) => setWho(e.target.value)}>{patients.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
        <label>Treatment<select value={treatment} onChange={(e) => setTreatment(e.target.value)}>{treatments.map((t) => <option key={t}>{t}</option>)}</select></label>

        <div role="group" aria-labelledby="book-with"><h3 id="book-with">With</h3>
          <div className="staff">{dentists.map((d) => <button key={d.id} type="button" aria-pressed={dentist === d.id} onClick={() => setDentist(d.id)}><Avatar name={d.name} /><span><b>{d.name}</b>{d.role}</span></button>)}</div>
        </div>
        <div role="group" aria-labelledby="book-day"><h3 id="book-day">Day</h3>
          <div className="day-chips">
            {days.map((d) => {
              const date = addDays(today, d), busy = appointments.filter((a) => a.day === d && a.dentist === dentist && a.status !== "cancelled").length;
              return <button key={d} type="button" aria-pressed={on === d} aria-label={`${formatDay(date)}, ${busy} booked`} onClick={() => setDay(d)}>{d === 0 ? "Today" : date.toLocaleDateString("en-GB", { weekday: "short" })}<b>{date.getDate()}</b><span><Icon name="person" />{busy}</span></button>;
            })}
          </div>
        </div>
        <div role="group" aria-labelledby="book-time"><h3 id="book-time">Time</h3>
          {free.length === 0 && <p className="problem">{person.name} has no free time that day.</p>}
          <div className="time-chips">
            {offered.filter((t) => t < breakFrom || t >= breakTo).map((t) => <button key={t} type="button" disabled={!free.includes(t)} aria-pressed={at === t} onClick={() => setStart(t)}>{clock(t)}</button>)}
          </div>
        </div>
      </div>
    </Sheet>
  );
}
