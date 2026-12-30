"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/icon";
import { Segments } from "@/components/mouth-3d";
import { usePanZoom } from "@/components/pan-zoom";
import { usePortal, type Decision } from "@/components/portal-state";
import { Relief3D } from "@/components/relief-3d";
import { usePhotos, type Photo } from "@/components/use-photos";
import { PatientStrip, ZoomKeys } from "@/components/workbench";
import { patients as samples, type Patient } from "@/data/patients";
import { progress } from "@/lib/clinic";
import type { Source } from "@/lib/relief-scene";
import { statusLabels, toothName } from "@/lib/teeth";

type Upload = Photo & { source?: Source };
type Mark = { id: number; x: number; y: number; note: string };
type Mode = "look" | "compare" | "mark" | "3d";

const choices: { label: string; text: string; icon: IconName; tone: string; status: Decision["status"]; message: (first: string) => string }[] = [
  { label: "All good", text: "Carry on as planned", tone: "ontrack", icon: "check", status: "ontrack", message: (n) => `Hi ${n}, your scan looks good. Carry on as you are and send your next photos on the usual day.` },
  { label: "Change instruction", text: "Adjust what they do at home", tone: "review", icon: "edit", status: "waiting", message: (n) => `Hi ${n}, please stay on your current step for 5 more days, then send new photos.` },
  { label: "Needs a visit", text: "Ask them to come in", tone: "urgent", icon: "calendar", status: "waiting", message: (n) => `Hi ${n}, we would like to see you at the clinic. Please call us to book a visit this week.` },
  { label: "Scan again", text: "The photos are not clear", tone: "missed", icon: "reset", status: "waiting", message: (n) => `Hi ${n}, some of your photos were unclear. Please take them again in bright light.` },
];

const loadImage = (src: string) => new Promise<HTMLImageElement>((done, fail) => {
  const image = new Image();
  image.onload = () => done(image);
  image.onerror = () => fail(new Error("not an image"));
  image.src = src;
});

export function ScanReview({ start, upload }: { start?: string; upload: boolean }) {
  const { patients, decided, decide, say } = usePortal();
  const queue = patients.filter((p) => p.status === "urgent" || p.status === "review");
  const [id, setId] = useState(start && samples.some((p) => p.id === start) ? start : queue[0]?.id ?? samples[0].id);
  const patient = patients.find((p) => p.id === id)!;
  const listed = queue.some((p) => p.id === id) ? queue : [patient, ...queue];
  const all = decided + queue.length;

  function send(decision: Decision) {
    decide(id, decision);
    say(`“${decision.label}” sent to ${patient.name}.`);
    const next = queue.find((p) => p.id !== id);
    if (next) setId(next.id);
  }

  return (
    <div className="bench">
      <h1 className="sr">Scan review</h1>
      <PatientStrip patients={listed} id={id} onPick={setId} label="Scans waiting">
        <div className="strip-end">
          <p role="status">{queue.length ? <><b>{queue.length}</b> {queue.length === 1 ? "scan" : "scans"} to go</> : <><b>All done.</b> <Link href="/dashboard">Back to the dashboard</Link></>}</p>
          <div className="bar"><i style={{ width: `${all ? (decided / all) * 100 : 100}%` }} /></div>
        </div>
      </PatientStrip>
      <Desk key={id} patient={patient} askUpload={upload} onSend={send} />
    </div>
  );
}

function Desk({ patient, askUpload, onSend }: { patient: Patient; askUpload: boolean; onSend: (d: Decision) => void }) {
  const { photos: shots, failed } = usePhotos(patient);
  const pz = usePanZoom();
  const [uploads, setUploads] = useState<Upload[]>([]);
  // Open on the photo that shows the tooth in question: back teeth are only visible from the side.
  const [current, setCurrent] = useState(() => { const fdi = Number(Object.keys(patient.teeth).find((n) => patient.teeth[Number(n)].label)); return fdi % 10 > 3 ? (fdi < 20 || fdi > 40 ? "right" : "left") : "front"; });
  const [mode, setMode] = useState<Mode>("look");
  const [split, setSplit] = useState(50);
  const [bright, setBright] = useState(100);
  const [tooth, setTooth] = useState(0);
  const [marks, setMarks] = useState<Record<string, Mark[]>>({});
  const [source, setSource] = useState<Source | null>(null);
  const [problem, setProblem] = useState("");
  const [over, setOver] = useState(false);
  const [choice, setChoice] = useState<(typeof choices)[number] | null>(null);
  const [message, setMessage] = useState("");
  const urls = useRef<string[]>([]), markId = useRef(0), slide = useRef(false), picker = useRef<HTMLInputElement>(null);

  useEffect(() => { const made = urls.current; return () => made.forEach((u) => URL.revokeObjectURL(u)); }, []);
  useEffect(() => { if (askUpload) picker.current?.focus(); }, [askUpload]);

  const all: Upload[] = [...shots, ...uploads];
  const shot = all.find((s) => s.id === current);
  const isStl = shot?.source?.kind === "stl";
  const shown: Mode = isStl ? "3d" : mode === "compare" && !shot?.before ? "look" : mode;
  const list = marks[current] ?? [];
  const checks = Object.entries(patient.teeth).map(([fdi, t]) => ({ fdi: Number(fdi), ...t })).filter((t) => t.status === "attention" || t.status === "broken").sort((a, b) => Number(!a.label) - Number(!b.label));
  const part = progress(patient.stage);

  useEffect(() => {
    if (shown !== "3d" || !shot) return;
    if (shot.source) { setSource(shot.source); return; }
    let stopped = false;
    loadImage(shot.now).then((image) => { if (!stopped) setSource({ kind: "photo", image }); }).catch(() => setProblem("That photo could not be opened."));
    return () => { stopped = true; };
  }, [shown, shot]);

  const add = useCallback(async (files: FileList | File[]) => {
    setProblem("");
    for (const file of files) {
      const stl = /\.stl$/i.test(file.name);
      if (!stl && !/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type)) { setProblem(`${file.name} is not supported. Use a JPG, PNG, WebP or STL file.`); continue; }
      if (stl && file.size < 134) { setProblem(`${file.name} is empty.`); continue; }
      if (file.size > (stl ? 80e6 : 20e6)) { setProblem(`${file.name} is too large. The limit is ${stl ? 80 : 20} MB.`); continue; }
      const added = { id: `upload-${crypto.randomUUID()}`, label: file.name, teeth: [] };
      if (stl) {
        const data = await file.arrayBuffer();
        setUploads((u) => [...u, { ...added, now: "", source: { kind: "stl", data } }]);
      } else {
        const url = URL.createObjectURL(file);
        urls.current.push(url);
        try {
          const image = await loadImage(url);
          setUploads((u) => [...u, { ...added, now: url, source: { kind: "photo", image } }]);
        } catch {
          setProblem(`${file.name} could not be opened. Save it as a JPG and try again.`);
          continue;
        }
      }
      setCurrent(added.id);
      setMode("3d");
    }
  }, []);

  const show = (id: string) => { setCurrent(id); setSource(null); setTooth(0); pz.reset(); };
  function lookAt(fdi: number) {
    const here = shot?.teeth.find((t) => t.fdi === fdi) ? shot : shots.find((s) => s.teeth.some((t) => t.fdi === fdi));
    const spot = here?.teeth.find((t) => t.fdi === fdi);
    if (!here || !spot) return;
    if (here.id !== current) setCurrent(here.id);
    if (shown === "3d") setMode("look");
    setTooth(fdi);
    requestAnimationFrame(() => pz.lookAt(spot, 2.4));
  }
  const setList = (next: Mark[]) => setMarks((m) => ({ ...m, [current]: next }));
  const mark = (x: number, y: number) => setList([...list, { id: ++markId.current, x, y, note: "" }]);
  const slideTo = (clientX: number) => { const box = pz.sheet.current!.getBoundingClientRect(); setSplit(Math.max(0, Math.min(100, ((clientX - box.left) / box.width) * 100))); };

  return (
    <div className="bench-grid">
      <section className={over ? "card studio dropping" : "card studio"} aria-label={`Photos of ${patient.name}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }} onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}>
        <div className={`photo-stage ${shown} ${pz.held ? "held" : ""}`} ref={pz.stage} {...(shown === "3d" ? {} : pz.on)}>
          {!shot ? <p className="stage-wait" role="status">{failed ? "The sample photos could not be drawn. You can still add your own." : "Preparing the photos"}</p>
            : shown === "3d" ? source && <Relief3D source={source} name={shot.label} />
            : (
              <div className="photo-sheet" ref={pz.sheet} style={pz.style}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={shot.now} alt={`${shot.label} photo, today`} draggable={false} style={{ filter: `brightness(${bright}%)` }} />
                {shown === "compare" && (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={shot.before} alt={`${shot.label} photo, first scan`} draggable={false} style={{ clipPath: `inset(0 ${100 - split}% 0 0)`, filter: `brightness(${bright}%)` }} />
                    <div className="divide" role="slider" tabIndex={0} aria-label="Slide between the first scan and today" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(split)} style={{ left: `${split}%`, "--back": 1 / pz.zoom } as React.CSSProperties}
                      onPointerDown={(e) => { slide.current = true; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={(e) => { if (slide.current) slideTo(e.clientX); }} onPointerUp={() => { slide.current = false; }} onPointerCancel={() => { slide.current = false; }}
                      onKeyDown={(e) => { const step = { ArrowLeft: -4, ArrowRight: 4 }[e.key]; if (step) { e.preventDefault(); setSplit(Math.max(0, Math.min(100, split + step))); } }}><i><Icon name="left" /><Icon name="right" /></i></div>
                  </>
                )}
                {shown === "look" && checks.map((c) => { const spot = shot.teeth.find((t) => t.fdi === c.fdi); return spot && (c.label || c.fdi === tooth) && (
                  <button key={c.fdi} type="button" className="spot" aria-pressed={tooth === c.fdi} style={{ left: `${spot.x * 100}%`, top: `${spot.y * 100}%`, scale: 1 / pz.zoom }} onClick={() => lookAt(c.fdi)}><span><b>{c.fdi}</b>{c.label ?? "Check"}</span></button>
                ); })}
                {shown === "mark" && (
                  <button type="button" data-through className="mark-area" aria-label="Add a mark. With the keyboard, it goes in the centre."
                    onClick={(e) => { if (!e.detail) return mark(50, 50); if (pz.dragged()) return; const box = e.currentTarget.getBoundingClientRect(); mark(((e.clientX - box.left) / box.width) * 100, ((e.clientY - box.top) / box.height) * 100); }} />
                )}
                {shown !== "compare" && list.map((m, i) => <b key={m.id} className="mark-ring" style={{ left: `${m.x}%`, top: `${m.y}%`, scale: 1 / pz.zoom }}><span>{i + 1}</span></b>)}
              </div>
            )}
          <div className="float mode-keys"><Segments label="Mode" value={shown} onChange={(m) => { setMode(m); setTooth(0); if (m === "3d") pz.reset(); }}
            options={isStl ? [{ id: "3d", label: "3D scan" }] : [{ id: "look", label: "Look" }, ...(shot?.before ? [{ id: "compare" as const, label: "Compare" }] : []), { id: "mark", label: "Mark" }, { id: "3d", label: "Build 3D" }]} /></div>
          {shot && shown !== "3d" && (
            <>
              <label className="float light-key"><Icon name="sun" /><input type="range" aria-label="Brightness" min="60" max="160" value={bright} onChange={(e) => setBright(Number(e.target.value))} /></label>
              <ZoomKeys pz={pz} />
              {shown === "compare" && <><span className="float when first">First scan</span><span className="float when">{patient.lastScan}</span></>}
            </>
          )}
          {over && <p className="drop-here"><Icon name="upload" />Drop to add it</p>}
        </div>

        <div className="reel">
          {all.map((s) => (
            <button key={s.id} type="button" aria-pressed={current === s.id} onClick={() => show(s.id)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {s.now ? <img src={s.now} alt="" /> : <i><Icon name="cube" /></i>}<span>{s.label}</span>
            </button>
          ))}
          <label><Icon name="add" /><span>Photo or STL</span><input ref={picker} type="file" multiple accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.stl" onChange={(e) => { if (e.target.files) add([...e.target.files]); e.target.value = ""; }} /></label>
        </div>
        {problem && <p role="alert" className="problem">{problem}</p>}
      </section>

      <aside className="card verdict">
        <div className="verdict-head">
          <div><h2>{patient.name}</h2><p>{patient.treatment}, {patient.stage.toLowerCase()}</p></div>
          <Link className="square" href={`/patients/${patient.id}`} aria-label={`Open ${patient.name}’s record`} title="Open record"><Icon name="person" /></Link>
        </div>
        {part !== null && <div className="bar"><i style={{ width: `${part * 100}%` }} /></div>}
        <p className="reason">{patient.reason}.</p>

        {shown === "mark" ? (
          <section>
            <h3>Your marks</h3>
            {list.length === 0 && <p>Click the photo where you see something. Drag to move around.</p>}
            <ol className="marks">
              {list.map((m, i) => (
                <li key={m.id}><b>{i + 1}</b>
                  <input value={m.note} aria-label={`Note for mark ${i + 1}`} placeholder="What do you see?" autoFocus onChange={(e) => setList(list.map((x) => (x.id === m.id ? { ...x, note: e.target.value } : x)))} />
                  <button type="button" aria-label={`Remove mark ${i + 1}`} onClick={() => setList(list.filter((x) => x.id !== m.id))}><Icon name="close" /></button>
                </li>
              ))}
            </ol>
          </section>
        ) : checks.length > 0 && (
          <section>
            <h3>Teeth to check</h3>
            <ul className="finds">{checks.map((c) => <li key={c.fdi}><button type="button" aria-pressed={tooth === c.fdi} disabled={!shots.length} onClick={() => lookAt(c.fdi)}><b className={c.status}>{c.fdi}</b><span><strong>{c.label ?? statusLabels[c.status]}</strong>{toothName(c.fdi)}</span><Icon name="right" /></button></li>)}</ul>
          </section>
        )}

        <section className="decide">
          <h3>Your decision</h3>
          <div className="decisions">
            {choices.map((c) => <button key={c.label} type="button" className={c.tone} aria-pressed={choice?.label === c.label} onClick={() => { setChoice(c); setMessage(c.message(patient.name.split(" ")[0])); }}><i><Icon name={c.icon} /></i><span><b>{c.label}</b>{c.text}</span></button>)}
          </div>
          {choice && (
            <form onSubmit={(e) => { e.preventDefault(); if (message.trim()) onSend({ status: choice.status, label: choice.label, message: message.trim() }); }}>
              <label>Message to {patient.name.split(" ")[0]}<textarea rows={3} required value={message} onChange={(e) => setMessage(e.target.value)} /></label>
              <button type="submit" className="button wide">Send decision<Icon name="send" /></button>
              <p className="fine">Demo: saved in the timeline, not really sent.</p>
            </form>
          )}
        </section>
      </aside>
    </div>
  );
}
