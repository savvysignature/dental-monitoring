// Teeth use FDI numbers: first digit is the quadrant, second counts out from the midline.
export type ToothStatus = "healthy" | "attention" | "broken" | "filling" | "missing" | "impacted";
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

// Average crown widths and depths in mm, from central incisor to third molar.
const upperWidths = [8.5, 6.5, 7.5, 7, 7, 10, 9, 8.5];
const lowerWidths = [5, 5.5, 7, 7, 7, 11, 10.5, 10];
const depths = [7, 6.5, 8, 9, 9, 11, 11, 10];

export type PlacedTooth = {
  fdi: number; x: number; y: number; angle: number;
  width: number; depth: number; labelX: number; labelY: number;
};

const RX = 125;
const RY = 150;
const CX = 175;
// Rounded so the server and the browser render identical markup.
const round = (n: number) => Math.round(n * 10) / 10;

function placeArch(order: number[], widths: number[], cy: number, side: 1 | -1): PlacedTooth[] {
  const steps = 720;
  const at = (i: number) => {
    const t = (Math.PI * i) / steps;
    return { t, x: CX - RX * Math.cos(t), y: cy + side * RY * Math.sin(t) };
  };
  const lengths = [0];
  for (let i = 1; i <= steps; i++) {
    const a = at(i - 1), b = at(i);
    lengths.push(lengths[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const total = order.reduce((sum, fdi) => sum + widths[(fdi % 10) - 1], 0);
  const scale = lengths[steps] / total;

  let used = 0;
  return order.map((fdi) => {
    const i = (fdi % 10) - 1;
    const width = widths[i] * scale;
    const middle = used + width / 2;
    used += width;
    const { t, x, y } = at(lengths.findIndex((length) => length >= middle));
    const nx = -Math.cos(t) / RX, ny = (side * Math.sin(t)) / RY;
    const size = Math.hypot(nx, ny);
    const offset = (depths[i] * scale) / 2 + 12;
    return {
      fdi,
      x: round(x),
      y: round(y),
      angle: round((Math.atan2(side * RY * Math.cos(t), RX * Math.sin(t)) * 180) / Math.PI),
      width: round(width * 0.92),
      depth: round(depths[i] * scale),
      labelX: round(x + (nx / size) * offset),
      labelY: round(y + (ny / size) * offset),
    };
  });
}

// Drawn as the dentist faces the patient, so the patient's right is on the left.
export const placedTeeth = [
  ...placeArch([18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28], upperWidths, 195, -1),
  ...placeArch([48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38], lowerWidths, 235, 1),
];
