"use client";

import { useEffect, useState } from "react";
import type { Patient } from "@/data/patients";
import type { Camera } from "@/lib/mouth-scene";

export type Photo = { id: string; label: string; now: string; before?: string; teeth: { fdi: number; x: number; y: number }[] };

export const angles: { id: Camera; label: string }[] = [
  { id: "front", label: "Front" }, { id: "right", label: "Right" }, { id: "left", label: "Left" }, { id: "upper", label: "Upper" }, { id: "lower", label: "Lower" },
];

// One hidden 3D scene draws the sample photos for the whole portal, and each set is kept.
let studio: Promise<NonNullable<Awaited<ReturnType<typeof import("@/lib/mouth-scene").createMouth>>>> | null = null;
const kept = new Map<string, Photo[]>();

async function shoot({ id, teeth, before }: Pick<Patient, "id" | "teeth" | "before">) {
  if (!studio) {
    studio = import("@/lib/mouth-scene").then(async ({ createMouth }) => (await createMouth(document.createElement("div"), () => null, () => {}, new AbortController().signal))!);
    studio.catch(() => { studio = null; });
  }
  const mouth = await studio;
  const saved = kept.get(id);
  if (saved) return saved;
  const take = () => angles.map((a) => mouth.picture(a.id, 1500, 900, true));
  mouth.setTeeth(teeth);
  const now = take();
  let then: typeof now = [];
  if (before) {
    const earlier = { ...teeth };
    for (const [fdi, move] of Object.entries(before)) earlier[Number(fdi)] = { ...(teeth[Number(fdi)] ?? { status: "healthy", note: "" }), move };
    mouth.setTeeth(earlier);
    then = take();
  }
  const photos = angles.map((a, i) => ({ ...a, now: now[i].url, teeth: now[i].teeth, before: then[i]?.url }));
  kept.set(id, photos);
  return photos;
}

export function usePhotos({ id, teeth, before }: Patient) {
  const [state, setState] = useState<{ photos: Photo[]; failed: boolean }>({ photos: kept.get(id) ?? [], failed: false });
  useEffect(() => {
    let stopped = false;
    shoot({ id, teeth, before }).then((photos) => { if (!stopped) setState({ photos, failed: false }); })
      .catch((error) => { console.error(error); if (!stopped) setState({ photos: [], failed: true }); });
    return () => { stopped = true; };
  }, [id, teeth, before]);
  return state;
}
