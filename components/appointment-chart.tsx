"use client";

import { useState } from "react";
import { Segments } from "@/components/mouth-3d";
import { usePortal } from "@/components/portal-state";
import { addDays, dayLoad, mondayOf } from "@/lib/clinic";

/** How many appointments there are, by day this week or by week around now. */
export function AppointmentChart() {
  const { today, appointments } = usePortal();
  const [range, setRange] = useState<"week" | "weeks">("week");
  if (!today) return <section className="card chart-card" aria-hidden="true" />;

  const monday = mondayOf(today), on = (date: Date) => dayLoad(date, today, appointments).count;
  const days = [0, 1, 2, 3, 4, 5, 6], week = (by: number) => days.reduce((n, d) => n + on(addDays(monday, by * 7 + d)), 0);
  const bars = range === "week"
    ? days.map((d) => { const date = addDays(monday, d); return { label: date.toLocaleDateString("en-GB", { weekday: "short" }), count: on(date), before: on(addDays(date, -7)), now: date.getTime() === today.getTime() }; })
    : [-3, -2, -1, 0, 1, 2].map((by) => { const date = addDays(monday, by * 7); return { label: date.toLocaleDateString("en-GB", { day: "numeric", month: "short" }), count: week(by), before: null, now: by === 0 }; });
  const top = Math.max(1, ...bars.flatMap((b) => [b.count, b.before ?? 0])), total = week(0), change = total - week(-1);

  return (
    <section className="card chart-card" aria-labelledby="chart-title">
      <div className="card-head">
        <div><h2 id="chart-title">Appointments</h2><p>{total} this week, {change === 0 ? "the same as" : `${Math.abs(change)} ${change > 0 ? "more" : "fewer"} than`} last week</p></div>
        <Segments label="Period" options={[{ id: "week", label: "This week" }, { id: "weeks", label: "6 weeks" }]} value={range} onChange={setRange} />
      </div>
      <ul className="bars" key={range}>
        {bars.map((b) => (
          <li key={b.label} className={b.now ? "now" : ""}>
            <div aria-hidden="true">
              {b.before !== null && <i className="before" style={{ height: `${(b.before / top) * 100}%` }} title={`${b.before} last week`} />}
              <i style={{ height: `${(b.count / top) * 100}%` }}><b>{b.count}</b></i>
            </div>
            <span>{b.label}</span><span className="sr">{b.count} appointments{b.before !== null && `, ${b.before} last week`}</span>
          </li>
        ))}
      </ul>
      {range === "week" ? <ul className="legend"><li className="this">This week</li><li className="last">Last week</li></ul> : <p className="fine">Each bar is one week, named by its Monday.</p>}
    </section>
  );
}
