"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Booking } from "@/components/booking";
import { useGlide } from "@/components/glide";
import { Avatar, Icon, type IconName } from "@/components/icon";
import { usePortal } from "@/components/portal-state";
import { Sheet } from "@/components/sheet";
import { patientStatuses } from "@/data/patients";

const pages: { href: string; label: string; icon: IconName }[] = [
  { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/appointments", label: "Appointments", icon: "calendar" },
  { href: "/patients", label: "Patients", icon: "patients" },
  { href: "/review", label: "Scan review", icon: "review" },
  { href: "/xrays", label: "X-rays", icon: "xray" },
];
// Shown so the client can see where the full product is going. None of these has a page yet.
const comingSoon: { title: string; items: { id: string; label: string; icon: IconName; text: string }[] }[] = [
  { title: "Care", items: [
    { id: "ai", label: "AI analysis", icon: "spark", text: "Points out possible problems in new photos and X-rays for the dentist to confirm." },
    { id: "plans", label: "Treatment plans", icon: "plan", text: "Sets out each step of treatment, with a version the patient can follow." },
    { id: "implants", label: "Implants", icon: "implant", text: "Tracks healing and bone level after surgery." },
    { id: "gums", label: "Gum care", icon: "gum", text: "Records pocket depths and follows gum health over time." },
    { id: "messages", label: "Messages", icon: "message", text: "Sends reminders and answers patients by text, email or WhatsApp." },
  ] },
  { title: "Business", items: [
    { id: "billing", label: "Billing", icon: "card", text: "Creates invoices, takes payments and shows what is still owed." },
    { id: "claims", label: "Insurance claims", icon: "shield", text: "Prepares claims from the treatment record and follows each one to payment." },
    { id: "stock", label: "Stock", icon: "box", text: "Counts materials and warns before anything runs out." },
    { id: "staff", label: "Staff and rota", icon: "patients", text: "Manages working hours, leave and who can see what." },
    { id: "reports", label: "Reports", icon: "chart", text: "Shows how the clinic is doing, by week, dentist and treatment." },
  ] },
];

// The bar along the bottom on phones. Everything else is under More.
const tabs: { href: string; label: string; icon: IconName }[] = [
  { href: "/dashboard", label: "Home", icon: "dashboard" }, { href: "/appointments", label: "Diary", icon: "calendar" }, { href: "/review", label: "Scans", icon: "review" }, { href: "/patients", label: "Patients", icon: "patients" },
];

/** Soft ribbons behind the glass. */
function Curves() {
  return (
    <svg className="curves" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="ribbon-a" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#7db2ff" /><stop offset="1" stopColor="#cfe2ff" /></linearGradient>
        <linearGradient id="ribbon-b" x1="0" y1="1" x2="1" y2="0"><stop stopColor="#9fc4fb" /><stop offset="1" stopColor="#dceaff" /></linearGradient>
        <linearGradient id="ribbon-c" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#c9bcff" /><stop offset="1" stopColor="#ece7ff" /></linearGradient>
      </defs>
      <path fill="url(#ribbon-a)" d="M700 -60C980 90 1040 330 1330 300S1660 60 1700 -40V-120H640Z" />
      <path fill="url(#ribbon-b)" d="M-60 620C240 520 420 760 700 800S1220 620 1700 860V1100H-60Z" />
      <path fill="url(#ribbon-c)" d="M1180 1060C1240 860 1420 800 1680 700V1060Z" />
      <g fill="none" stroke="#fff" strokeWidth="2">{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M-60 ${560 + i * 26}C240 ${460 + i * 26} 420 ${700 + i * 22} 700 ${740 + i * 18}S1220 ${560 + i * 24} 1700 ${800 + i * 16}`} />)}</g>
    </svg>
  );
}

/** Patient search that answers while you type. Enter opens the full list. */
function Finder() {
  const { patients } = usePortal();
  const router = useRouter();
  const [text, setText] = useState("");
  const [at, setAt] = useState(-1);
  const [shut, setShut] = useState(false);
  const word = text.trim().toLowerCase();
  const found = word && !shut ? patients.filter((p) => `${p.name} ${p.treatment}`.toLowerCase().includes(word)).slice(0, 5) : [];
  return (
    <form className="search finder" role="search" onSubmit={(e) => { e.preventDefault(); router.push(found[at] ? `/patients/${found[at].id}` : `/patients?q=${encodeURIComponent(text.trim())}`); }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setShut(true); }} onFocus={() => setShut(false)}>
      <Icon name="search" />
      <input type="search" role="combobox" aria-label="Search patients" aria-expanded={found.length > 0} aria-controls="found" aria-activedescendant={found[at] ? `found-${found[at].id}` : undefined} autoComplete="off" placeholder="Search patients" value={text}
        onChange={(e) => { setText(e.target.value); setAt(-1); setShut(false); }}
        onKeyDown={(e) => { const step = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (step && found.length) { e.preventDefault(); setAt((at + step + found.length) % found.length); } else if (e.key === "Escape") setShut(true); }} />
      {word && !shut && (
        <ul id="found" role="listbox" aria-label="Patients found">
          {found.length === 0 && <li className="none">No patient matches “{text.trim()}”</li>}
          {found.map((p, i) => (
            <li key={p.id} id={`found-${p.id}`} role="option" aria-selected={i === at} className={p.status}>
              <Link href={`/patients/${p.id}`} tabIndex={-1}><Avatar name={p.name} /><span><b>{p.name}</b>{p.treatment}</span><span className="status">{patientStatuses.find((s) => s.id === p.status)?.label}</span></Link>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}

export function Frame({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { patients, booking, setBooking } = usePortal();
  const [narrow, setNarrow] = useState(false);
  const [finding, setFinding] = useState(false);
  const [more, setMore] = useState(false);
  const menu = useGlide<HTMLElement>(`${path}${narrow}`);
  const waiting = patients.filter((p) => p.status !== "ontrack" && p.status !== "waiting");
  const toReview = waiting.filter((p) => p.status === "urgent" || p.status === "review").length;

  return (
    <div className={narrow ? "portal narrow" : "portal"}>
      <Curves />
      <aside className="side">
        <Link href="/dashboard" className="brand"><span><Icon name="tooth" /></span><b>Savvy<small>Dental Portal</small></b></Link>
        <button type="button" className="fold" aria-expanded={!narrow} aria-label="Menu labels" onClick={() => setNarrow(!narrow)}><Icon name={narrow ? "right" : "left"} /></button>
        <div className="clinic"><Icon name="clinic" /><p><b>Harbour Dental</b>Demo, not for clinical use</p></div>
        <div className="side-scroll">
        <nav aria-label="Main" className="glide" ref={menu}>
          {pages.map((p) => (
            <Link key={p.href} href={p.href} title={narrow ? p.label : undefined} aria-current={path.startsWith(p.href) ? "page" : undefined}>
              <Icon name={p.icon} /><span>{p.label}</span>{p.href === "/review" && toReview > 0 && <em aria-label={`${toReview} waiting`}>{toReview}</em>}
            </Link>
          ))}
        </nav>
          {comingSoon.map((group) => (
            <section key={group.title} aria-label={`${group.title}, coming soon`} className="later">
              <h2>{group.title}</h2>
              {group.items.map((c) => (
                <div key={c.id}>
                  <button type="button" popoverTarget={`soon-${c.id}`} title={narrow ? `${c.label}, coming soon` : undefined}><Icon name={c.icon} /><span>{c.label}</span><small>Soon</small></button>
                  <div id={`soon-${c.id}`} popover="auto" role="dialog" aria-labelledby={`soon-${c.id}-title`} className="soon-box">
                    <Icon name={c.icon} />
                    <h3 id={`soon-${c.id}-title`}>{c.label}<small>Coming soon</small></h3>
                    <p>{c.text}</p>
                    <button type="button" className="button" popoverTarget={`soon-${c.id}`} popoverTargetAction="hide">Got it</button>
                  </div>
                </div>
              ))}
            </section>
          ))}
        </div>
        <Link href="/login" className="leave" title={narrow ? "Sign out" : undefined}><Icon name="exit" /><span>Sign out</span></Link>
      </aside>

      <div className="body">
        <header className={finding ? "topbar finding" : "topbar"}>
          {/^\/patients\/./.test(path) && <Link href="/patients" className="back" aria-label="Back to patients"><Icon name="left" /></Link>}
          <p className="here">{pages.find((p) => path.startsWith(p.href))?.label}</p>
          <Finder key={path} />
          <button type="button" className="round find" aria-expanded={finding} aria-label="Search" onClick={() => setFinding(!finding)}><Icon name={finding ? "close" : "search"} /></button>
          <button type="button" className="round main" aria-label="New appointment" title="New appointment" onClick={() => setBooking({})}><Icon name="add" /></button>
          <button type="button" className="round" popoverTarget="alerts" aria-label={`Alerts, ${waiting.length} waiting`} title="Alerts"><Icon name="bell" />{waiting.length > 0 && <i />}</button>
          <div id="alerts" popover="auto" className="menu" role="dialog" aria-label="Alerts">
            <h2>{waiting.length ? "Waiting for you" : "Nothing is waiting"}</h2>
            <ul>
              {waiting.map((p) => (
                <li key={p.id} className={p.status}>
                  <Link href={`/patients/${p.id}`} onClick={() => document.getElementById("alerts")?.hidePopover()}>
                    <Avatar name={p.name} /><span><b>{p.name}</b>{p.reason}</span><span className="status">{patientStatuses.find((s) => s.id === p.status)?.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="me"><Avatar name="Dr Amelia Hart" /><p><b>Dr Amelia Hart</b>Orthodontist</p></div>
        </header>
        <main>{children}</main>
      </div>
      <nav className="tab-bar" aria-label="App">
        {tabs.map((t) => <Link key={t.href} href={t.href} aria-current={path.startsWith(t.href) ? "page" : undefined}><i><Icon name={t.icon} />{t.href === "/review" && toReview > 0 && <em>{toReview}<span className="sr"> waiting</span></em>}</i>{t.label}</Link>)}
        <button type="button" aria-current={path.startsWith("/xrays") ? "page" : undefined} onClick={() => setMore(true)}><i><Icon name="more" /></i>More</button>
      </nav>
      {more && (
        <Sheet title="More" onClose={() => setMore(false)}>
          <div className="who"><Avatar name="Dr Amelia Hart" /><p>Harbour Dental, demo account<b>Dr Amelia Hart</b></p></div>
          <ul className="cells"><li><Link href="/xrays" onClick={() => setMore(false)}><Icon name="xray" /><b>X-rays</b><Icon name="right" /></Link></li></ul>
          {comingSoon.map((g) => <section key={g.title}><h3>{g.title}, coming soon</h3><ul className="cells">{g.items.map((c) => <li key={c.id}><Icon name={c.icon} /><p><b>{c.label}</b>{c.text}</p></li>)}</ul></section>)}
          <ul className="cells"><li><Link href="/login"><Icon name="exit" /><b>Sign out</b></Link></li></ul>
          <p className="fine">Demo with made-up patients. Not for clinical use.</p>
        </Sheet>
      )}
      {booking && <Booking patientId={booking.patientId} onClose={() => setBooking(null)} />}
    </div>
  );
}
