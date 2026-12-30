"use client";

import { useEffect, useRef, useState } from "react";
import { AppointmentDetails } from "@/components/appointment-details";
import { Agenda, MonthView, WeekStrip, WeekView } from "@/components/calendar-views";
import { Avatar, Icon } from "@/components/icon";
import { Segments } from "@/components/mouth-3d";
import { usePortal } from "@/components/portal-state";
import { appointmentStatuses, dentists, type Appointment } from "@/data/appointments";
import { addDays, breakFrom, breakTo, clash, clock, closes, daysFrom, formatDay, mondayOf, opens, span } from "@/lib/clinic";

const HOUR = 100; // pixels
const hours = Array.from({ length: closes - opens + 1 }, (_, i) => opens + i);

export function Appointments({ start }: { start: number }) {
  const { appointments, today, setBooking, saveAppointment, say } = usePortal();
  const [view, setView] = useState<"day" | "week" | "month">("day");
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

  const date = addDays(today, day), monday = mondayOf(date), sunday = addDays(monday, 6);
  const seen = who ? appointments.filter((a) => a.dentist === who) : appointments;
  const listed = seen.filter((a) => a.day === day);
  const from = view === "day" ? day : daysFrom(today, view === "week" ? monday : new Date(date.getFullYear(), date.getMonth(), 1));
  const to = view === "day" ? day : daysFrom(today, view === "week" ? sunday : new Date(date.getFullYear(), date.getMonth() + 1, 0));
  const count = seen.filter((a) => a.day >= from && a.day <= to && a.status !== "cancelled").length;
  const title = view === "day" ? formatDay(date) : view === "month" ? date.toLocaleDateString("en-GB", { month: "long", year: "numeric" }) : `${monday.getDate()}${monday.getMonth() === sunday.getMonth() ? "" : ` ${monday.toLocaleDateString("en-GB", { month: "short" })}`} to ${sunday.getDate()} ${sunday.toLocaleDateString("en-GB", { month: "short" })}`;
  // Months step to the first day, so the 31st never skips a short month.
  const step = (by: number) => setDay(view === "month" ? daysFrom(today, new Date(date.getFullYear(), date.getMonth() + by, 1)) : day + by * (view === "week" ? 7 : 1));
  const openDay = (next: number) => { setDay(next); setView("day"); };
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
        <Segments label="View" value={view} onChange={setView} options={[{ id: "day", label: "Day" }, { id: "week", label: "Week" }, { id: "month", label: "Month" }]} />
        <div className="diary-day">
          <button type="button" className="square" aria-label={`Previous ${view}`} onClick={() => step(-1)}><Icon name="left" /></button>
          <h1 aria-live="polite">{title}<span>{count} {count === 1 ? "appointment" : "appointments"}</span></h1>
          <button type="button" className="square" aria-label={`Next ${view}`} onClick={() => step(1)}><Icon name="right" /></button>
          <button type="button" className="ghost" disabled={from <= 0 && to >= 0} onClick={() => setDay(0)}>Today</button>
        </div>
        <div className="diary-end">
          <select aria-label="Show diary for" value={who} onChange={(e) => setWho(e.target.value)}><option value="">Everyone</option>{dentists.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
          <button type="button" className="button" onClick={() => setBooking({})}><Icon name="add" />New appointment</button>
        </div>
      </div>
      {view !== "day" && <ul className="legend diary-key">{Object.entries(appointmentStatuses).map(([id, label]) => <li key={id} className={id}>{label}</li>)}</ul>}
      {view === "week" && <WeekView today={today} appointments={seen} day={day} onDay={openDay} onOpen={setChosen} />}
      {view === "month" && <MonthView today={today} appointments={seen} day={day} onDay={setDay} onOpen={setChosen} onOpenDay={() => setView("day")} onAdd={() => setBooking({})} />}
      {view === "day" && <><WeekStrip today={today} appointments={seen} day={day} onDay={setDay} /><div className="phone-only"><Agenda list={listed} onOpen={setChosen} /></div>
      <div className="diary-scroll wide-only" tabIndex={0} role="region" aria-label="Diary">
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
      </div></>}
      {appointment && <AppointmentDetails key={appointment.id} appointment={appointment} today={today} onClose={() => setChosen(null)} />}
    </div>
  );
}
