"use client";

import Link from "next/link";
import { useState } from "react";
import { AppointmentChart } from "@/components/appointment-chart";
import { Avatar, Icon } from "@/components/icon";
import { useGlide } from "@/components/glide";
import { MonthCard } from "@/components/month-card";
import { usePortal } from "@/components/portal-state";
import { patientStatuses } from "@/data/patients";
import { slotsPerDay } from "@/lib/clinic";

const groups = [{ id: "all", label: "All" }, { id: "scans", label: "Scans" }, { id: "follow", label: "Follow up" }] as const;

function Figure({ href, value, label, line, share, tone }: { href: string; value: number; label: string; line: string; share: number; tone: string }) {
  const percent = Math.round(share * 100);
  return (
    <Link href={href} className={`card figure ${tone}`}>
      <p><b>{value}</b>{label}</p>
      <p>{line}<span>{percent}%</span></p>
      <div className="bar"><i style={{ width: `${percent}%` }} /></div>
    </Link>
  );
}

export function Dashboard() {
  const { patients, decided, appointments, today } = usePortal();
  const [group, setGroup] = useState<(typeof groups)[number]["id"]>("all");
  const [open, setOpen] = useState<string | null>("omar-haddad");
  const waiting = patientStatuses.filter((s) => s.id !== "ontrack" && s.id !== "waiting").flatMap((s) => patients.filter((p) => p.status === s.id));
  const pills = useGlide<HTMLDivElement>(group);
  const isScan = (status: string) => status === "urgent" || status === "review";
  const shown = waiting.filter((p) => group === "all" || (group === "scans") === isScan(p.status));
  const kept = appointments.filter((a) => a.day === 0 && a.status !== "cancelled");
  const missed = patients.filter((p) => p.status === "missed").length;
  const scans = waiting.filter((p) => isScan(p.status)).length;

  return (
    <div className="overview">
      <h1>{today ? today.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }) : "Today"}</h1>
      <div className="figures">
        <Figure href="/review" tone="teal" value={scans} label={scans === 1 ? "scan to review" : "scans to review"} line="Reviewed so far" share={decided + scans ? decided / (decided + scans) : 1} />
        <Figure href="/appointments" tone="sky" value={kept.length} label="appointments today" line="Diary filled" share={kept.reduce((n, a) => n + a.length * 2, 0) / slotsPerDay} />
        <Figure href="/patients" tone="sun" value={missed} label={missed === 1 ? "patient missing scans" : "patients missing scans"} line="Sending on time" share={1 - missed / patients.length} />
      </div>

      <section className="card queue-col" aria-labelledby="queue-title">
        <div className="card-head"><div><h2 id="queue-title">Patient queue</h2><p>{waiting.length ? `${waiting.length} waiting for you` : "Everyone is dealt with"}</p></div></div>
        <div className="pills glide" role="group" aria-label="Show" ref={pills}>{groups.map((g) => <button key={g.id} type="button" aria-pressed={group === g.id} onClick={() => { setGroup(g.id); setOpen(waiting.find((p) => g.id === "all" || (g.id === "scans") === isScan(p.status))?.id ?? null); }}>{g.label}</button>)}</div>
        {shown.length === 0 && <p className="quiet">No one is waiting here.</p>}
        <ul>
          {shown.map((p) => (
            <li key={p.id} className={`ticket ${p.status}`}>
              <button type="button" aria-expanded={open === p.id} onClick={() => setOpen(open === p.id ? null : p.id)}>
                <Avatar name={p.name} /><span><b>{p.name}</b>{open === p.id ? p.treatment : p.reason}</span><span className="status">{patientStatuses.find((s) => s.id === p.status)?.label}</span>
              </button>
              {open === p.id && (
                <div>
                  <p>{p.reason}.</p>
                  <p>Suggested next step<b>{p.steps[0].what}</b></p>
                  <div>
                    <Link className="button" href={isScan(p.status) ? `/review?patient=${p.id}` : p.status === "new" ? `/xrays?patient=${p.id}` : `/patients/${p.id}?tab=appointments`}>{isScan(p.status) ? "Review scan" : p.status === "new" ? "See X-rays" : "Follow up"}</Link>
                    <Link className="ghost" href={`/patients/${p.id}`}><Icon name="person" />Record</Link>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <MonthCard />
      <AppointmentChart />
    </div>
  );
}
