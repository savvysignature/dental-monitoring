"use client";

import { useEffect, useRef, useState } from "react";
import { Segments } from "@/components/mouth-3d";
import type { Relief, Source } from "@/lib/relief-scene";

export function Relief3D({ source, name }: { source: Source; name: string }) {
  const host = useRef<HTMLDivElement>(null);
  const relief = useRef<Relief | null>(null);
  const [failed, setFailed] = useState(false);
  const [surface, setSurface] = useState<"photo" | "mesh" | "solid">("photo");
  const [depth, setDepth] = useState(15);
  const photo = source.kind === "photo";

  useEffect(() => {
    let stopped = false;
    setFailed(false);
    import("@/lib/relief-scene").then(({ createRelief }) => {
      if (stopped) return;
      relief.current = createRelief(host.current!, source);
      setSurface("photo");
      setDepth(15);
    }).catch((error) => { console.error(error); if (!stopped) setFailed(true); });
    return () => { stopped = true; relief.current?.dispose(); relief.current = null; };
  }, [source]);

  return (
    <div className="relief">
      <div className="relief-stage" ref={host}>
        {failed && <p className="mouth-wait" role="alert">This file could not be shown in 3D. Check that it opens in another program, then upload it again.</p>}
        <Segments label="Surface" options={[{ id: "photo", label: photo ? "Photo" : "Enamel" }, { id: "mesh", label: "Mesh" }, { id: "solid", label: "Solid" }]} value={surface} onChange={(s) => { setSurface(s); relief.current?.setSurface(s); }} />
      </div>
      <div className="relief-foot">
        <p>{photo ? <><b>Estimated depth.</b> Built from one flat photo, so it shows shape but cannot be measured.</> : <><b>{name}</b> Real scan shape from the uploaded STL file.</>}</p>
        {photo && <label>Depth <input type="range" min="0" max="30" value={depth} onChange={(e) => { setDepth(Number(e.target.value)); relief.current?.setDepth(Number(e.target.value)); }} /></label>}
      </div>
    </div>
  );
}
