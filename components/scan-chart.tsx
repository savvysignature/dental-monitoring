"use client";

import { useEffect, useRef, useState } from "react";
import { Segments } from "@/components/mouth-3d";
import { usePortal } from "@/components/portal-state";
import { scansReceived } from "@/data/appointments";
import { addDays } from "@/lib/clinic";

const left = 34, right = 22, top = 14, bottom = 28;
/** A smooth line that never rises above or dips below its own points. */
const curve = (values: number[], x: (i: number) => number, y: (v: number) => number) => values.map((v, i) => {
  if (!i) return `M${x(0)} ${y(v)}`;
  const mid = (x(i - 1) + x(i)) / 2;
  return `C${mid} ${y(values[i - 1])} ${mid} ${y(v)} ${x(i)} ${y(v)}`;
}).join("");

export function ScanChart() {
  const [range, setRange] = useState<"week" | "month">("week");
  const [at, setAt] = useState<number | null>(null);
  const plot = useRef<HTMLDivElement>(null);
  const [{ W, H }, setSize] = useState({ W: 600, H: 320 });
  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => { const { width, height } = entry.contentRect; if (width && height) setSize({ W: Math.round(width), H: Math.round(height) }); });
    watch.observe(plot.current!);
    return () => watch.disconnect();
  }, []);
  const { latest, before } = scansReceived[range], week = range === "week", last = latest.length - 1, max = week ? 30 : 150;
  const x = (i: number) => left + (i * (W - left - right)) / last, y = (v: number) => top + (1 - v / max) * (H - top - bottom);
  const line = (values: number[]) => curve(values, x, y);
  const { today } = usePortal();
  const days = latest.map((_, i) => (!week ? (i === last ? "This week" : `${last - i} wk ago`) : i === last ? "Today" : today ? addDays(today, i - 6).toLocaleDateString("en-GB", { weekday: "short" }) : ""));
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0), total = sum(latest), more = total - sum(before);

  return (
    <section className="card chart-card" aria-labelledby="scan-chart">
      <div className="card-head">
        <div><h2 id="scan-chart">Scans received</h2><p>{total} in the last {week ? "7 days" : "4 weeks"}, {more} more than before</p></div>
        <Segments label="Period" options={[{ id: "week", label: "Week" }, { id: "month", label: "Month" }]} value={range} onChange={(r) => { setRange(r); setAt(null); }} />
      </div>
      <div className="plot" ref={plot}>
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" onPointerLeave={() => setAt(null)}
          onPointerMove={(e) => { const box = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(last, Math.round((((e.clientX - box.left) / box.width) * W - left) / ((W - left - right) / last))))); }}>
          {[0, 1, 2, 3].map((n) => (n * max) / 3).map((v) => <g key={v}><line className="grid" x1={left} x2={W - right} y1={y(v)} y2={y(v)} /><text x={left - 10} y={y(v)} className="tick-y">{v}</text></g>)}
          {days.map((d, i) => <text key={i} x={x(i)} y={H - 6} className="tick-x">{d}</text>)}
          <path key={`area-${range}`} className="area" d={`${line(latest)}L${x(last)} ${y(0)}L${x(0)} ${y(0)}Z`} />
          <path className="then" d={line(before)} />
          <path key={range} className="now" pathLength="1" d={line(latest)} />
          {at !== null && <><line className="cross" x1={x(at)} x2={x(at)} y1={top} y2={y(0)} /><circle className="then" cx={x(at)} cy={y(before[at])} r="5" /><circle className="now" cx={x(at)} cy={y(latest[at])} r="6" /></>}
        </svg>
        {at !== null && <div className="tip" style={{ left: `${(x(at) / W) * 100}%`, top: `${(y(Math.max(latest[at], before[at])) / H) * 100}%` }}><b>{latest[at]} scans</b>{days[at]}, {before[at]} the {week ? "week" : "month"} before</div>}
      </div>
      <ul className="legend"><li className="now">{week ? "Last 7 days" : "Last 4 weeks"}</li><li className="then">{week ? "7 days before" : "4 weeks before"}</li></ul>
      <table className="sr"><caption>Scans received</caption><thead><tr><th>Day</th><th>Latest</th><th>Before</th></tr></thead><tbody>{days.map((d, i) => <tr key={i}><th>{d}</th><td>{latest[i]}</td><td>{before[i]}</td></tr>)}</tbody></table>
    </section>
  );
}
