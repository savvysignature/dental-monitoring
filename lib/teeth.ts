// Teeth use FDI numbers: first digit is the quadrant, second counts out from the midline.
export type ToothStatus = "healthy" | "attention" | "broken" | "crown" | "filling" | "missing" | "impacted";
export type ToothRecord = {
  status: ToothStatus;
  note: string;
  /** Made-up health score out of 100, shown on the dashboard cards. */
  score?: number;
  /** Short text for the pin on the 3D model. */
  label?: string;
  /** Out-of-line position on the 3D model: turn in radians, distance outwards in mm. */
  move?: { turn: number; out: number };
};

export const statusLabels: Record<ToothStatus, string> = {
  healthy: "Nothing recorded",
  attention: "Needs attention",
  broken: "Broken",
  crown: "Crown (cap)",
  filling: "Filling",
  missing: "Missing or unerupted",
  impacted: "Impacted",
};

const quadrants = ["upper right", "upper left", "lower left", "lower right"];
const names = [
  "central incisor", "lateral incisor", "canine", "first premolar",
  "second premolar", "first molar", "second molar", "third molar (wisdom tooth)",
];

export function toothName(fdi: number) {
  const name = `${quadrants[Math.floor(fdi / 10) - 1]} ${names[(fdi % 10) - 1]}`;
  return name[0].toUpperCase() + name.slice(1);
}

/** Universal (US) number, 1 to 32, counted clockwise from the upper right wisdom tooth. */
export function toUniversal(fdi: number) {
  const n = fdi % 10;
  return [9 - n, 8 + n, 25 - n, 24 + n][Math.floor(fdi / 10) - 1];
}

// As the dentist faces the patient, so the patient's right is on the left.
export const upperRow = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
export const lowerRow = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
