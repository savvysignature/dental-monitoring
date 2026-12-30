"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/icon";
import { usePortal } from "@/components/portal-state";
import { dayLoad, formatDay, monthGrid, slotsPerDay } from "@/lib/clinic";

export function MonthCard() {
  const { today, appointments } = usePortal();
  const [shift, setShift] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  if (!today) return <section className="card month" aria-hidden="true" />;

  const first = new Date(today.getFullYear(), today.getMonth() + shift, 1);
  const cells = monthGrid(first.getFullYear(), first.getMonth());
  const chosen = picked === null ? null : cells.find((d) => d?.getTime() === picked) ?? null;
  const place = chosen ? cells.indexOf(chosen) : 0;
  const load = chosen && dayLoad(chosen, today, appointments);
  const move = (by: number) => { setShift(shift + by); setPicked(null); };

  return (
    <section className="card month" aria-labelledby="month-title">
      <div className="card-head">
        <div><h2 id="month-title">Calendar</h2><p>{first.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</p></div>
        <div className="arrows"><button type="button" className="square" aria-label="Previous month" onClick={() => move(-1)}><Icon name="left" /></button><button type="button" className="square" aria-label="Next month" onClick={() => move(1)}><Icon name="right" /></button></div>
      </div>
      <div className="month-days">
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => <span key={d} aria-hidden="true">{d}</span>)}
        {cells.map((date, i) => {
          if (!date) return <i key={`empty-${i}`} />;
          const day = dayLoad(date, today, appointments), full = day.booked / slotsPerDay;
          const tone = day.closed ? "shut" : day.days < 0 ? "past" : full > 0.5 ? "busy" : "open";
          return (
            <button key={date.getTime()} type="button" className={`${tone} ${day.days === 0 ? "today" : ""}`} aria-pressed={picked === date.getTime()}
              aria-label={`${formatDay(date)}, ${day.closed ? "closed" : `${day.count} appointments`}`} onClick={() => setPicked(picked === date.getTime() ? null : date.getTime())}>
              {date.getDate()}
            </button>
          );
        })}
        {chosen && load && (
          <div className="day-pop" role="dialog" aria-label={formatDay(chosen)} style={{ "--col": place % 7, "--row": Math.floor(place / 7), "--up": place >= 21 ? 1 : 0 } as React.CSSProperties}
            onKeyDown={(e) => { if (e.key === "Escape") setPicked(null); }}>
            <div><b>{formatDay(chosen)}</b><button type="button" aria-label="Close" onClick={() => setPicked(null)}><Icon name="close" /></button></div>
            {load.closed ? <p>The clinic is closed.</p> : (
              <>
                <p><strong>{load.count}</strong> {load.count === 1 ? "appointment" : "appointments"}</p>
                <div className="bar"><i style={{ width: `${(load.booked / slotsPerDay) * 100}%` }} /></div>
                <ul><li>Free half hours<b>{slotsPerDay - load.booked}</b></li><li>Cancelled<b>{load.cancelled}</b></li></ul>
                {Math.abs(load.days) < 60 && <Link className="button" href={`/appointments?day=${load.days}`}>Open this day</Link>}
              </>
            )}
          </div>
        )}
      </div>
      <div className="month-foot"><ul className="legend"><li className="open">Space</li><li className="busy">Busy</li><li className="past">Past</li></ul></div>
    </section>
  );
}
