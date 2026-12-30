import saved from "../data/samples.json" with { type: "json" };
import type { Patient } from "../data/patients.ts";

/** Where a tooth sits in a picture, as shares of its width and height. */
export type Spot = { fdi: number; x: number; y: number };
export type Photo = { id: string; label: string; now: string; before?: string; teeth: Spot[] };
export type Film = { url: string; width: number; height: number; /** mm across the picture, or 0 when unknown */ mm: number; teeth: Spot[] };

const spots = (list: number[][]): Spot[] => list.map(([fdi, x, y]) => ({ fdi, x, y }));
const angles = { front: "Front", right: "Right", left: "Left", upper: "Upper", lower: "Lower" };
type Index = { photos: Record<string, { before: boolean; spots: Record<string, number[][]> }>; xrays: Record<string, Record<string, { width: number; height: number; mm: number; teeth: number[][] }>> };
const index = saved as unknown as Index;

// The pictures are ordinary files, drawn once with the /bake page, so no page needs 3D just to show them.
export function photosOf({ id }: Patient): Photo[] {
  const set = index.photos[id];
  if (!set) return []; // a patient added during the demo
  return Object.entries(angles).map(([angle, label]) => ({ id: angle, label, now: `/samples/photos/${id}/${angle}.webp`, before: set.before ? `/samples/photos/${id}/${angle}-before.webp` : undefined, teeth: spots(set.spots[angle]) }));
}
export function filmOf({ id }: Patient, view: string): Film | undefined {
  const film = index.xrays[id]?.[view];
  return film && { ...film, url: `/samples/xrays/${id}-${view}.webp`, teeth: spots(film.teeth) };
}
/** The model has no wisdom teeth, so those borrow the tooth beside them. */
export const toothPicture = (fdi: number, broken = false) => `/samples/teeth/${broken ? `${fdi}-broken` : fdi % 10 === 8 ? fdi - 1 : fdi}.webp`;
