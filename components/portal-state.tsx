"use client";

import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { appointments as diary, type Appointment } from "@/data/appointments";
import { details as sampleDetails, type Details } from "@/data/details";
import { patients as samples, type Patient } from "@/data/patients";
import { fillDiary } from "@/lib/clinic";
import { makePatient, type NewPatient } from "@/lib/new-patient";

export type Decision = { status: "ontrack" | "waiting"; label: string; message: string };

type Portal = {
  patients: Patient[];
  /** Contact and medical details by patient id. */
  details: Record<string, Details>;
  addPatient: (form: NewPatient) => Patient;
  decided: number;
  decide: (id: string, decision: Decision) => void;
  appointments: Appointment[];
  saveAppointment: (appointment: Appointment) => void;
  notes: Record<string, string>;
  setNote: (key: string, text: string) => void;
  /** Today's date, or null while the page is still loading on the server. */
  today: Date | null;
  /** The appointment form: closed, open, or open for one patient. */
  booking: { patientId?: string } | null;
  setBooking: (booking: { patientId?: string } | null) => void;
  /** Shows a short message at the bottom, with an optional way back. */
  say: (text: string, undo?: () => void) => void;
};
const Context = createContext<Portal | null>(null);

const never = () => () => {};
const midnight = () => new Date().setHours(0, 0, 0, 0);

/** Changes last until the page is reloaded, so every demo starts fresh. */
export function PortalState({ children }: { children: React.ReactNode }) {
  const [added, setAdded] = useState<ReturnType<typeof makePatient>[]>([]);
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [changes, setChanges] = useState<Record<string, Appointment>>({});
  const [notes, setNotes] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(sampleDetails).map(([id, d]) => [id, d.note])));
  const [booking, setBooking] = useState<Portal["booking"]>(null);
  const [message, setMessage] = useState<{ text: string; undo?: () => void } | null>(null);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), 6000);
    return () => clearTimeout(timer);
  }, [message]);
  const time = useSyncExternalStore(never, midnight, () => 0);
  const filled = useMemo(() => (time ? fillDiary(new Date(time), diary) : diary), [time]);
  const appointments = useMemo(() => {
    const known = new Set(filled.map((a) => a.id));
    return [...filled.map((a) => changes[a.id] ?? a), ...Object.values(changes).filter((a) => !known.has(a.id))];
  }, [filled, changes]);
  const details = { ...sampleDetails, ...Object.fromEntries(added.map((a) => [a.patient.id, a.details])) };
  function addPatient(form: NewPatient) {
    const made = makePatient(form, added.length + 1);
    setAdded((all) => [made, ...all]);
    setNotes((all) => ({ ...all, [made.patient.id]: made.details.note }));
    return made.patient;
  }
  const current = [...added.map((a) => a.patient), ...samples].map((p) => {
    const d = decisions[p.id];
    return d ? { ...p, status: d.status, reason: d.label, timeline: [{ when: "Just now", what: `${d.label}. Message: “${d.message}”` }, ...p.timeline] } : p;
  });
  return (
    <Context value={{
      patients: current, details, addPatient, decided: Object.keys(decisions).length, decide: (id, d) => setDecisions((all) => ({ ...all, [id]: d })),
      appointments, saveAppointment: (a) => setChanges((all) => ({ ...all, [a.id]: a })),
      notes, setNote: (key, text) => setNotes((all) => ({ ...all, [key]: text })),
      today: time ? new Date(time) : null, booking, setBooking, say: (text, undo) => setMessage({ text, undo }),
    }}>
      {children}
      <div className="toast" role="status">{message && <p key={message.text}>{message.text}{message.undo && <button type="button" onClick={() => { message.undo!(); setMessage(null); }}>Undo</button>}</p>}</div>
    </Context>
  );
}

export function usePortal() {
  const portal = useContext(Context);
  if (!portal) throw new Error("usePortal needs PortalState around it");
  return portal;
}
