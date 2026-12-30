"use client";

import { useEffect, useRef, useState } from "react";
import { useGlide } from "@/components/glide";
import { Icon, type IconName } from "@/components/icon";
import type { Command } from "@/lib/assistant";
import type { Camera, CrownStage, Look, Mouth } from "@/lib/mouth-scene";
import { statusLabels, toothName, type ToothRecord } from "@/lib/teeth";

const looks: { id: Look; label: string }[] = [
  { id: "realistic", label: "Realistic" }, { id: "solid", label: "Solid" }, { id: "mesh", label: "Mesh" },
];
const views: { id: Camera; label: string }[] = [
  { id: "right", label: "Right" }, { id: "front", label: "Front" }, { id: "left", label: "Left" },
  { id: "upper", label: "Upper" }, { id: "lower", label: "Lower" },
];
// Same order as the bites stored in the model.
const bites = [
  { label: "Aligned", text: "The arches line up and the teeth share the bite evenly." },
  { label: "Overjet", text: "The lower jaw sits too far back, so the front teeth do not meet." },
  { label: "Open bite", text: "The back teeth touch first and leave a gap at the front." },
  { label: "Crossbite", text: "The lower jaw sits to one side, so the arches do not line up." },
];
const crownSteps: { id: CrownStage; label: string; text: string }[] = [
  { id: "broken", label: "Broken", text: "The tooth as it is now." },
  { id: "prepared", label: "Prepared", text: "The tooth is shaped to make room." },
  { id: "fitted", label: "Crown (cap) fitted", text: "The cap covers the tooth down to the gum." },
];

export function Segments<T extends string | number>({ label, options, value, onChange }: { label: string; options: { id: T; label: string }[]; value: T | null; onChange: (id: T) => void }) {
  const box = useGlide<HTMLDivElement>(value);
  return (
    <div className="segments glide" role="group" aria-label={label} ref={box}>
      {options.map((o) => <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)}>{o.label}</button>)}
    </div>
  );
}

function Tool({ icon, label, on, onClick }: { icon: IconName; label: string; on?: boolean; onClick: () => void }) {
  return <button type="button" aria-pressed={on} onClick={onClick}><Icon name={icon} />{label}</button>;
}

type Props = {
  teeth: Record<number, ToothRecord>;
  selected: number;
  onSelect: (fdi: number) => void;
  /** A change asked for from outside, such as the assistant. */
  command?: Command;
};

export function Mouth3D({ teeth, selected, onSelect, command }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const pins = useRef(new Map<number, HTMLElement>());
  const calls = useRef({ onSelect });
  const [mouth, setMouth] = useState<Mouth | null>(null);
  const [failed, setFailed] = useState(false);
  const [look, setLook] = useState<Look>("realistic");
  const [camera, setCamera] = useState<Camera | null>(null);
  const [open, setOpen] = useState(false);
  const [bite, setBite] = useState(0);
  const [contacts, setContacts] = useState(false);
  const [roots, setRoots] = useState(false);
  const [tab, setTab] = useState<"views" | "bite" | "crown">("views");
  const [pictures, setPictures] = useState<Partial<Record<Camera, string>>>({});
  const broken = Number(Object.keys(teeth).find((fdi) => ["broken", "crown"].includes(teeth[Number(fdi)].status)) ?? 0);
  const asRecorded: CrownStage = teeth[broken]?.status === "crown" ? "fitted" : "broken";
  const [crown, setCrown] = useState<CrownStage>(asRecorded);
  const shownTab = tab === "crown" && !broken ? "views" : tab;

  useEffect(() => { calls.current = { onSelect }; });
  useEffect(() => {
    const stop = new AbortController();
    let made: Mouth | null = null;
    import("@/lib/mouth-scene")
      .then(({ createMouth }) => createMouth(host.current!, (fdi) => pins.current.get(fdi) ?? null, (fdi) => calls.current.onSelect(fdi), stop.signal))
      .then((m) => {
        if (stop.signal.aborted) return m?.dispose();
        made = m;
        setMouth(m);
      })
      .catch((error) => { console.error(error); if (!stop.signal.aborted) setFailed(true); });
    return () => { stop.abort(); made?.dispose(); };
  }, []);

  useEffect(() => {
    if (!mouth) return;
    mouth.setTeeth(teeth);
    setCrown(asRecorded);
    setPictures(Object.fromEntries(views.map((v) => [v.id, mouth.picture(v.id, 320, 200).url])));
  }, [mouth, teeth, asRecorded]);
  useEffect(() => { mouth?.select(selected); }, [mouth, teeth, selected]);
  useEffect(() => { mouth?.setLook(look); }, [mouth, look]);
  useEffect(() => { mouth?.setOpen(open); }, [mouth, open]);
  useEffect(() => { mouth?.setBite(bite); }, [mouth, bite]);
  useEffect(() => { mouth?.setContacts(contacts); }, [mouth, contacts]);
  useEffect(() => { mouth?.setSeeThrough(roots); }, [mouth, roots]);
  useEffect(() => { mouth?.setCrown(crown); }, [mouth, crown]);
  useEffect(() => {
    if (!command || !mouth) return;
    if (command.open !== undefined) setOpen(command.open);
    if (command.bite !== undefined) { setBite(command.bite); setTab("bite"); }
    if (command.contacts !== undefined) setContacts(command.contacts);
    if (command.roots !== undefined) setRoots(command.roots);
    if (command.crown) { setCrown(command.crown); setTab("crown"); }
    if (command.tooth) { calls.current.onSelect(command.tooth); setCamera(null); mouth.setCamera("front"); mouth.look(command.tooth); }
  }, [mouth, command]);

  const goTo = (next: Camera) => { setCamera(next); mouth?.setCamera(next); };
  const toggleMouth = () => { if (camera === "upper" || camera === "lower") goTo("front"); setOpen(!open); };
  const reset = () => { setLook("realistic"); setOpen(false); setBite(0); setContacts(false); setRoots(false); setCrown(asRecorded); onSelect(0); goTo("front"); };
  const pinned = Object.entries(teeth).filter(([fdi, t]) => t.label && !(Number(fdi) === broken && crown !== asRecorded));

  return (
    <div className="mouth">
      <div className="tools" role="toolbar" aria-label="3D view">
        <Tool icon="open" label={open ? "Close mouth" : "Open mouth"} onClick={toggleMouth} />
        <Tool icon="bite" label="Bite marks" on={contacts} onClick={() => setContacts(!contacts)} />
        <Tool icon="tooth" label="Roots" on={roots} onClick={() => setRoots(!roots)} />
        <Tool icon="mesh" label="Mesh" on={look === "mesh"} onClick={() => setLook(look === "mesh" ? "realistic" : "mesh")} />
        <Tool icon="cube" label="Solid" on={look === "solid"} onClick={() => setLook(look === "solid" ? "realistic" : "solid")} />
        <Tool icon="plus" label="Zoom in" onClick={() => mouth?.zoom(0.78)} />
        <Tool icon="minus" label="Zoom out" onClick={() => mouth?.zoom(1.28)} />
        <Tool icon="reset" label="Reset" onClick={reset} />
      </div>

      <div className="mouth-card">
        <div className="mouth-stage" ref={host} onPointerDown={() => camera && camera !== "upper" && camera !== "lower" && setCamera(null)}>
          {!mouth && <p className="mouth-wait" role="status">{failed ? "The 3D view could not start. Try another browser, or use the tooth chart in the patient’s record." : "Loading the 3D teeth"}</p>}
          <div className="pins" hidden={!mouth}>
            {pinned.map(([fdi, t]) => (
              <button key={fdi} type="button" className={`pin ${t.status} ${Number(fdi) >= 30 ? "below" : ""}`} aria-pressed={selected === Number(fdi)}
                ref={(el) => { if (el) pins.current.set(Number(fdi), el); else pins.current.delete(Number(fdi)); }}
                onClick={() => onSelect(Number(fdi))}>
                <span><b>{fdi}</b> {t.label}</span>
              </button>
            ))}
          </div>
          {selected > 0 && (
            <p className="mouth-tooth" role="status"><b>{selected}</b> {toothName(selected)}<span>{teeth[selected] ? teeth[selected].note : statusLabels.healthy}</span></p>
          )}
        </div>

        <Segments label="Show below" options={[{ id: "views", label: "Views" }, { id: "bite", label: "Compare bites" }, ...(broken ? [{ id: "crown" as const, label: `Crown (cap) for ${broken}` }] : [])]} value={shownTab} onChange={setTab} />
        <div className="mouth-below">
          {shownTab === "views" && (
            <div className="thumbs">
              {views.map((v) => (
                <button key={v.id} type="button" aria-pressed={camera === v.id} onClick={() => goTo(v.id)}>
                  {/* Drawn in the browser from the 3D model, so there is no file for next/image to serve. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {pictures[v.id] ? <img src={pictures[v.id]} alt="" /> : <span className="thumb-wait" />}
                  {v.label}
                </button>
              ))}
            </div>
          )}
          {shownTab === "bite" && (
            <div className="choices">
              {bites.map((b, i) => <button key={b.label} type="button" aria-pressed={bite === i} onClick={() => { setBite(i); setOpen(false); }}><b>{b.label}</b>{b.text}{mouth && <em>{mouth.bites[i].touching.length} of 14 upper teeth touch</em>}</button>)}
            </div>
          )}
          {shownTab === "crown" && (
            <div className="choices">
              {crownSteps.map((s) => <button key={s.id} type="button" aria-pressed={crown === s.id} onClick={() => { setCrown(s.id); setCamera(null); mouth?.setCamera("front"); mouth?.look(broken); }}><b>{s.label}</b>{s.id === "broken" && asRecorded === "fitted" ? "The tooth before treatment." : s.text}</button>)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
