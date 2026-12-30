"use client";

import { Avatar, Icon } from "@/components/icon";
import { appointmentStatuses, dentists, type Appointment } from "@/data/appointments";
import { addDays, clock, dayLoad, mondayOf, monthGrid, span } from "@/lib/clinic";

type Shared = { today: Date; appointments: Appointment[]; onDay: (day: number) => void };
type Load = ReturnType<typeof dayLoad>;
const names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const inOrder = (list: Appointment[]) => [...list].sort((a, b) => a.start - b.start);

/** How many people are coming, as a small icon and number. */
const Count = ({ load }: { load: Load }) => (load.closed ? <span className="shut">Closed</span> : <span className="count"><Icon name="person" />{load.count}</span>);
/** One dot for each appointment, coloured by how it stands. */
const Dots = ({ load }: { load: Load }) => <span className="dots" aria-hidden="true">{inOrder(load.listed).map((a) => <i key={a.id} className={a.status} />)}</span>;
const spoken = (date: Date, load: Load) => `${date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}, ${load.closed ? "closed" : `${load.count} appointments`}`;

/** The seven days around the one on show, each with its count. */
export function WeekStrip({ today, appointments, day, onDay }: Shared & { day: number }) {
  const monday = mondayOf(addDays(today, day));
  return (
    <div className="week-strip" role="group" aria-label="Days this week">
      {names.map((name, i) => {
        const date = addDays(monday, i), load = dayLoad(date, today, appointments);
        return <button key={name} type="button" className={load.days === 0 ? "today" : ""} aria-pressed={load.days === day} aria-label={spoken(date, load)} onClick={() => onDay(load.days)}><span>{name}</span><b>{date.getDate()}</b><Count load={load} /></button>;
      })}
    </div>
  );
}

/** Appointments in time order. Phones use this in place of the hour grid. */
export function Agenda({ list, onOpen }: { list: Appointment[]; onOpen: (id: string) => void }) {
  if (!list.length) return <p className="quiet">No appointments.</p>;
  return (
    <ul className="agenda">
      {inOrder(list).map((a) => (
        <li key={a.id}><button type="button" className={`slip ${a.status}`} aria-label={`${span(a)}, ${a.name}, ${a.treatment}, ${appointmentStatuses[a.status]}`} onClick={() => onOpen(a.id)}>
          <time>{clock(a.start)}</time><span><b>{a.name}</b>{a.treatment}</span><Avatar name={dentists.find((d) => d.id === a.dentist)!.name} />
        </button></li>
      ))}
    </ul>
  );
}

export function WeekView({ today, appointments, day, onDay, onOpen }: Shared & { day: number; onOpen: (id: string) => void }) {
  const monday = mondayOf(addDays(today, day));
  return (
    <div className="week" tabIndex={0} role="region" aria-label="Week">
      {names.map((name, i) => {
        const date = addDays(monday, i), load = dayLoad(date, today, appointments);
        return (
          <section key={name} className={`${load.days === 0 ? "today" : ""} ${load.closed ? "shut-day" : ""}`} aria-label={spoken(date, load)}>
            <button type="button" onClick={() => onDay(load.days)} title="Open this day"><span>{name}</span><b>{date.getDate()}</b><Count load={load} /></button>
            {load.closed ? <p>Closed</p> : <Agenda list={load.listed} onOpen={onOpen} />}
          </section>
        );
      })}
    </div>
  );
}

/** The month as a grid, with the chosen day listed beside it. */
export function MonthView({ today, appointments, day, onDay, onOpen, onOpenDay, onAdd }: Shared & { day: number; onOpen: (id: string) => void; onOpenDay: () => void; onAdd: () => void }) {
  const chosen = addDays(today, day), picked = dayLoad(chosen, today, appointments);
  return (
    <div className="month-view">
      <div className="big-month">
        {names.map((n) => <span key={n} aria-hidden="true">{n}</span>)}
        {monthGrid(chosen.getFullYear(), chosen.getMonth()).map((date, i) => {
          if (!date) return <i key={`gap-${i}`} />;
          const load = dayLoad(date, today, appointments);
          return (
            <button key={date.getTime()} type="button" className={`${load.days === 0 ? "today" : ""} ${load.closed ? "shut-day" : ""}`} aria-pressed={load.days === day} aria-label={spoken(date, load)} onClick={() => onDay(load.days)} onDoubleClick={onOpenDay}>
              <b>{date.getDate()}</b><Count load={load} /><Dots load={load} />
              <span className="chips" aria-hidden="true">{inOrder(load.listed.filter((a) => a.status !== "cancelled")).slice(0, 3).map((a) => <em key={a.id} className={a.status}>{clock(a.start)} {a.name}</em>)}</span>
            </button>
          );
        })}
      </div>
      <aside aria-label={spoken(chosen, picked)}>
        <header><div><h2>{chosen.toLocaleDateString("en-GB", { weekday: "long" })}</h2><p>{chosen.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}</p></div><Count load={picked} /></header>
        <div className="day-list">{picked.closed ? <p className="quiet">The clinic is closed.</p> : <Agenda list={picked.listed} onOpen={onOpen} />}</div>
        <footer><button type="button" className="ghost" onClick={onOpenDay}>Open day</button><button type="button" className="button" onClick={onAdd}><Icon name="add" />Add</button></footer>
      </aside>
    </div>
  );
}
