"use client";

import { useState } from "react";
import { patients } from "@/data/patients";
import type { Camera } from "@/lib/mouth-scene";
import type { XrayView } from "@/lib/xray-scene";

const angles: Camera[] = ["front", "right", "left", "upper", "lower"];
const films: XrayView[] = ["panoramic", "right", "left", "front"];

async function save(name: string, body: string | Blob) {
  const sent = await fetch(`http://127.0.0.1:4545/${name}`, { method: "PUT", body });
  if (!sent.ok) throw new Error(`${name} was not saved`);
}
const file = async (url: string) => (await fetch(url)).blob();

export function Bake() {
  const [log, setLog] = useState("");

  async function run() {
    const [{ createMouth }, { drawXray }] = await Promise.all([import("@/lib/mouth-scene"), import("@/lib/xray-scene")]);
    const mouth = (await createMouth(document.createElement("div"), () => null, () => {}, new AbortController().signal))!;
    const index = { photos: {} as Record<string, unknown>, xrays: {} as Record<string, unknown> };
    for (const { id, teeth, before } of patients) {
      setLog(`Drawing ${id}`);
      mouth.setTeeth(teeth);
      const spots: Record<string, unknown> = {};
      for (const angle of angles) { const shot = mouth.picture(angle, 1500, 900, true); spots[angle] = shot.teeth.map((t) => [t.fdi, Number(t.x.toFixed(3)), Number(t.y.toFixed(3))]); await save(`photos/${id}/${angle}.webp`, await file(shot.url)); }
      index.photos[id] = { before: Boolean(before), spots };
      const broken = Object.keys(teeth).find((fdi) => teeth[Number(fdi)].status === "broken");
      if (broken) await save(`teeth/${broken}-broken.webp`, await file(mouth.toothPicture(Number(broken))));
      if (before) {
        const earlier = { ...teeth };
        for (const [fdi, move] of Object.entries(before)) earlier[Number(fdi)] = { ...(teeth[Number(fdi)] ?? { status: "healthy", note: "" }), move };
        mouth.setTeeth(earlier);
        for (const angle of angles) await save(`photos/${id}/${angle}-before.webp`, await file(mouth.picture(angle, 1500, 900, true).url));
      }
    }
    mouth.setTeeth({});
    for (const quadrant of [10, 20, 30, 40]) for (let n = 1; n <= 7; n++) await save(`teeth/${quadrant + n}.webp`, await file(mouth.toothPicture(quadrant + n)));
    mouth.dispose();
    for (const patient of patients) {
      const list: Record<string, unknown> = {};
      for (const view of films) { setLog(`X-ray ${patient.id} ${view}`); const { url, width, height, mm, teeth } = await drawXray(patient, view); list[view] = { width, height, mm, teeth: teeth.map((t) => [t.fdi, Number(t.x.toFixed(3)), Number(t.y.toFixed(3))]) }; await save(`xrays/${patient.id}-${view}.webp`, await file(url)); }
      index.xrays[patient.id] = list;
    }
    await save("samples.json", JSON.stringify(index));
    setLog("Done");
  }

  return <main style={{ padding: "2rem" }}><h1>Redraw sample pictures</h1><p>Run “node scripts/save-samples.mjs” first.</p><button type="button" className="button" onClick={() => run().catch((e) => { console.error(e); setLog(String(e)); })}>Draw and save</button><p role="status">{log}</p></main>;
}
