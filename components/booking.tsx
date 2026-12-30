"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { usePortal } from "@/components/portal-state";
import { dentists, treatments, type Appointment } from "@/data/appointments";
import { addDays, breakFrom, clash, clock, closes, formatDay, opens } from "@/lib/clinic";

const times = Array.from({ length: (closes - opens) * 2 }, (_, i) => opens + i / 2).filter((t) => t < breakFrom || t >= breakFrom + 1);

/** Opens as a real dialog, so focus stays inside and Escape closes it. */
export function Modal({ title, className = "", onClose, children }: { title: string; className?: string; onClose: () => void; children: React.ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = box.current!; d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={box} className={`modal ${className}`} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div>{children}</div>
    </dialog>
  );
}

/** Makes a new appointment, or moves an existing one. */
export function Booking({ patientId, moving, onClose }: { patientId?: string; moving?: Appointment; onClose: () => void }) {
  const { patients, appointments, saveAppointment, today } = usePortal();
  const [who, setWho] = useState(moving?.patientId ?? patientId ?? patients[0].id);
  const [treatment, setTreatment] = useState(moving?.treatment ?? treatments[0]);
  const [dentist, setDentist] = useState(moving?.dentist ?? dentists[0].id);
  const [day, setDay] = useState(Math.max(0, moving?.day ?? 1));
  const [start, setStart] = useState(moving?.start ?? 9);
  const [saved, setSaved] = useState(false);
  if (!today) return null;

  const id = moving?.id ?? `A-${1100 + appointments.length}`;
  const wanted: Appointment = { id, patientId: moving ? moving.patientId : who, name: moving?.name ?? patients.find((p) => p.id === who)!.name, treatment, dentist, day, start, length: moving?.length ?? 0.5, status: "booked" };
  const problem = clash(appointments, wanted);
  const person = dentists.find((d) => d.id === dentist)!;

  return (
    <Modal title={moving ? "Move appointment" : "New appointment"} onClose={onClose}>
      <div className="modal-head"><h2>{moving ? `Move ${moving.name}` : "New appointment"}</h2><button type="button" className="square" aria-label="Close" onClick={onClose}><Icon name="close" /></button></div>
      {saved ? (
        <div className="booked" role="status">
          <span><Icon name="check" /></span>
          <h3>{moving ? "Appointment moved" : "Appointment booked"}</h3>
          <p>{wanted.name}, {treatment.toLowerCase()} with {person.name} on {formatDay(addDays(today, day))} at {clock(start)}.</p>
          <button type="button" className="button" onClick={onClose}>Done</button>
        </div>
      ) : (
        <form className="fields" onSubmit={(e) => { e.preventDefault(); if (!problem) { saveAppointment(wanted); setSaved(true); } }}>
          {!moving && <label className="full">Patient<select value={who} onChange={(e) => setWho(e.target.value)}>{patients.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
          <label>Treatment<select value={treatment} onChange={(e) => setTreatment(e.target.value)}>{treatments.map((t) => <option key={t}>{t}</option>)}</select></label>
          <label>With<select value={dentist} onChange={(e) => setDentist(e.target.value)}>{dentists.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
          <label>Day<select value={day} onChange={(e) => setDay(Number(e.target.value))}>{Array.from({ length: 21 }, (_, d) => <option key={d} value={d}>{d === 0 ? "Today, " : ""}{formatDay(addDays(today, d))}</option>)}</select></label>
          <label>Time<select value={start} onChange={(e) => setStart(Number(e.target.value))}>{(times.includes(start) ? times : [...times, start].sort((a, b) => a - b)).map((t) => <option key={t} value={t}>{clock(t)}</option>)}</select></label>
          <p className={problem ? "problem full" : "free full"} role="status">{problem || `${person.name} is free at ${clock(start)}.`}</p>
          <button type="submit" className="button full" disabled={Boolean(problem)}>{moving ? "Move appointment" : "Book appointment"}</button>
        </form>
      )}
    </Modal>
  );
}
