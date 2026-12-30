"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { usePanZoom } from "@/components/pan-zoom";
import { ZoomKeys } from "@/components/workbench";
import type { Patient } from "@/data/patients";
import { statusLabels, toothName } from "@/lib/teeth";
import type { Xray, XrayView } from "@/lib/xray-scene";

const views: { id: XrayView; label: string; text: string }[] = [
  { id: "panoramic", label: "Panoramic", text: "Whole mouth" }, { id: "right", label: "Bitewing, right", text: "Back teeth" }, { id: "left", label: "Bitewing, left", text: "Back teeth" }, { id: "front", label: "Upper front", text: "Close-up" },
];
type Point = { x: number; y: number };
type Film = { id: string; label: string; text: string; image?: Xray };

export function XrayViewer({ patient }: { patient: Patient }) {
  const pz = usePanZoom();
  const [films, setFilms] = useState<Film[]>(views);
  const [current, setCurrent] = useState("panoramic");
  const [failed, setFailed] = useState(false);
  const [problem, setProblem] = useState("");
  const [bright, setBright] = useState(100);
  const [contrast, setContrast] = useState(110);
  const [inverted, setInverted] = useState(false);
  const [numbers, setNumbers] = useState(false);
  const [tool, setTool] = useState<"move" | "measure">("move");
  const [line, setLine] = useState<Point[]>([]);
  const [tooth, setTooth] = useState(0);
  const urls = useRef<string[]>([]);

  useEffect(() => {
    let stopped = false;
    (async () => {
      const { drawXray } = await import("@/lib/xray-scene");
      for (const v of views) {
        const image = await drawXray(patient, v.id);
        if (stopped) return;
        setFilms((all) => all.map((f) => (f.id === v.id ? { ...f, image } : f)));
        await new Promise((r) => setTimeout(r)); // let the page breathe between films
      }
    })().catch((error) => { console.error(error); if (!stopped) setFailed(true); });
    return () => { stopped = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a patient's X-rays depend only on who they are
  }, [patient.id]);
  useEffect(() => { const made = urls.current; return () => made.forEach((u) => URL.revokeObjectURL(u)); }, []);

  const film = films.find((f) => f.id === current)!, image = film.image;
  const flagged = Object.entries(patient.teeth).map(([fdi, t]) => ({ fdi: Number(fdi), ...t })).filter((t) => ["broken", "attention", "impacted", "filling"].includes(t.status)).sort((a, b) => Number(!a.label) - Number(!b.label) || a.fdi - b.fdi);
  const show = (id: string) => { setCurrent(id); setLine([]); setTooth(0); pz.reset(); };
  const startAgain = () => { show(current); setBright(100); setContrast(110); setInverted(false); setNumbers(false); setTool("move"); };

  function lookAt(fdi: number) {
    const target = image?.teeth.some((t) => t.fdi === fdi) ? film : films.find((f) => f.image?.teeth.some((t) => t.fdi === fdi));
    const spot = target?.image?.teeth.find((t) => t.fdi === fdi);
    if (!target || !spot) return;
    if (target.id !== current) { setCurrent(target.id); setLine([]); }
    setTooth(fdi);
    requestAnimationFrame(() => pz.lookAt(spot, target.id === "panoramic" ? 2.8 : 1.6));
  }
  function measure(e: React.MouseEvent) {
    if (tool !== "measure" || pz.dragged() || !pz.sheet.current || (e.target as HTMLElement).closest("button, input, label")) return;
    const b = pz.sheet.current.getBoundingClientRect(), p = { x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height };
    if (p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1) setLine(line.length === 1 ? [line[0], p] : [p]);
  }
  function upload(file?: File) {
    setProblem("");
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setProblem("Use a JPG, PNG or WebP. DICOM files are not supported in the demo.");
    if (file.size > 30e6) return setProblem("That file is too large. The limit is 30 MB.");
    const url = URL.createObjectURL(file), picture = new Image();
    urls.current.push(url);
    picture.onload = () => { const id = `own-${urls.current.length}`; setFilms((all) => [...all, { id, label: file.name, text: "Uploaded", image: { url, width: picture.naturalWidth, height: picture.naturalHeight, mm: 0, teeth: [] } }]); show(id); };
    picture.onerror = () => setProblem(`${file.name} could not be opened.`);
    picture.src = url;
  }

  const length = image && line.length === 2 ? Math.hypot((line[1].x - line[0].x) * image.mm, ((line[1].y - line[0].y) * image.mm * image.height) / image.width) : 0;

  return (
    <div className="lightbox">
      <div className={`film-stage ${tool} ${pz.held ? "held" : ""}`} ref={pz.stage} {...pz.on} onClick={measure} onDoubleClick={(e) => { if (tool === "move" && !(e.target as HTMLElement).closest("button, input, label")) pz.zoomBy(2, { x: e.clientX, y: e.clientY }); }}>
        {image ? (
          <div ref={pz.sheet} className="film-sheet" style={{ aspectRatio: `${image.width} / ${image.height}`, "--ratio": image.width / image.height, ...pz.style } as React.CSSProperties}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image.url} alt={`${film.label} X-ray of ${patient.name}`} draggable={false} style={{ filter: `brightness(${bright}%) contrast(${contrast}%) invert(${inverted ? 1 : 0})` }} />
            {image.teeth.filter((t) => numbers || t.fdi === tooth).map((t) => <b key={t.fdi} className={t.fdi === tooth ? "chosen" : ""} style={{ left: `${t.x * 100}%`, top: `${t.y * 100}%`, scale: 1 / pz.zoom }}>{t.fdi}</b>)}
            {line.length === 2 && <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1={line[0].x * 100} y1={line[0].y * 100} x2={line[1].x * 100} y2={line[1].y * 100} /></svg>}
            {line.map((p, i) => <i key={i} style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, scale: 1 / pz.zoom }} />)}
          </div>
        ) : <p className="stage-wait" role="status">{failed ? "The sample X-rays could not be drawn in this browser. You can still upload one." : "Developing the X-ray"}</p>}

        <div className="float film-tools" role="toolbar" aria-label="X-ray tools" aria-orientation="vertical">
          <button type="button" aria-pressed={tool === "move"} title="Hand: drag to move" onClick={() => setTool("move")}><Icon name="hand" /><span>Hand</span></button>
          <button type="button" aria-pressed={tool === "measure"} disabled={!image?.mm} title={image && !image.mm ? "An uploaded picture has no scale to measure with" : "Measure between two points"} onClick={() => { setTool("measure"); setLine([]); }}><Icon name="ruler" /><span>Measure</span></button>
          <button type="button" aria-pressed={numbers} disabled={!image?.teeth.length} title="Show tooth numbers" onClick={() => setNumbers(!numbers)}><Icon name="tooth" /><span>Numbers</span></button>
          <button type="button" aria-pressed={inverted} title="Swap black and white" onClick={() => setInverted(!inverted)}><Icon name="invert" /><span>Invert</span></button>
          <button type="button" title="Start again" onClick={startAgain}><Icon name="reset" /><span>Reset</span></button>
        </div>
        <div className="float film-light">
          <label title="Brightness"><Icon name="sun" /><input type="range" aria-label="Brightness" min="50" max="180" value={bright} onChange={(e) => setBright(Number(e.target.value))} /></label>
          <label title="Contrast"><Icon name="contrast" /><input type="range" aria-label="Contrast" min="60" max="220" value={contrast} onChange={(e) => setContrast(Number(e.target.value))} /></label>
        </div>
        <p className="float film-name"><b>{film.label}</b>{patient.name}, sample</p>
        <ZoomKeys pz={pz} />
        {tool === "measure" && image && <p className="film-tip" role="status">{length ? `About ${length.toFixed(1)} mm` : line.length ? "Click the second point" : "Click two points to measure"}</p>}
      </div>

      <div className="film-row">
        <div className="reel films">
          {films.map((f) => (
            <button key={f.id} type="button" aria-pressed={current === f.id} onClick={() => show(f.id)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {f.image ? <img src={f.image.url} alt="" /> : <i />}<span>{f.label}</span>
            </button>
          ))}
          <label><Icon name="upload" /><span>Upload an X-ray</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} /></label>
        </div>
        {problem && <p className="problem" role="alert">{problem}</p>}
        <div className="tooth-chips" role="group" aria-label="Teeth to look at">
          {flagged.length === 0 && <p>Nothing is recorded for {patient.name}.</p>}
          {flagged.map((t) => <button key={t.fdi} type="button" aria-pressed={tooth === t.fdi} title={toothName(t.fdi)} disabled={!films.some((f) => f.image?.teeth.some((x) => x.fdi === t.fdi))} onClick={() => lookAt(t.fdi)}><b className={t.status}>{t.fdi}</b>{t.label ?? statusLabels[t.status]}</button>)}
        </div>
      </div>
    </div>
  );
}
