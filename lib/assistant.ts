import type { Patient } from "../data/patients.ts";
import { toothName } from "./teeth.ts";

/** What the 3D view should do alongside an answer. */
export type Command = { open?: boolean; bite?: number; contacts?: boolean; roots?: boolean; crown?: "broken" | "fitted"; tooth?: number };
export type Answer = { text: string; command?: Command };

export const questions = ["What needs attention?", "Is the bite aligned?", "Show the roots", "What is next?"];

const has = (text: string, ...words: string[]) => words.some((w) => new RegExp(`\\b${w}`).test(text));

/** Fixed answers from the sample record. No AI is involved, and the panel says so. */
export function answer(question: string, patient: Patient): Answer {
  const q = question.toLowerCase();
  const first = patient.name.split(" ")[0];
  const flagged = Object.entries(patient.teeth)
    .filter(([, t]) => t.status === "attention" || t.status === "broken")
    .sort(([, a], [, b]) => (a.score ?? 100) - (b.score ?? 100));
  const broken = flagged.find(([, t]) => t.status === "broken");

  const number = Number(q.match(/\b[1-4][1-8]\b/)?.[0]);
  if (number) {
    const record = patient.teeth[number];
    return { text: `${number} is the ${toothName(number).toLowerCase()}. ${record?.note ?? "Nothing is recorded for it."}`, command: { tooth: number } };
  }
  const crowned = Object.keys(patient.teeth).find((fdi) => patient.teeth[Number(fdi)].status === "crown");
  if (has(q, "crown", "caps?\\b", "broken")) {
    if (!broken && crowned) return { text: `Tooth ${crowned} has a crown (cap). ${patient.teeth[Number(crowned)].note}`, command: { crown: "fitted", tooth: Number(crowned) } };
    return broken
      ? { text: `Tooth ${broken[0]} is broken. This is how it would look with a crown fitted.`, command: { crown: "fitted", tooth: Number(broken[0]) } }
      : { text: `No broken teeth or crowns are recorded for ${first}.` };
  }
  if (has(q, "root", "bone", "gum")) return { text: "The gums are now see-through, so you can see the roots and jawbone.", command: { roots: true, open: false } };
  if (has(q, "bite", "align(ed|ment)?\\b", "close", "meet"))
    return { text: "The mouth is closed with bite marks on. Blue shows where the model’s teeth touch. This is an illustration, not a measurement of this patient.", command: { open: false, bite: 0, contacts: true } };
  if (has(q, "open")) return { text: "The mouth is open.", command: { open: true } };
  if (has(q, "next", "plan", "step", "do\\b")) return { text: patient.steps.map((s) => `${s.when}: ${s.what}.`).join("\n") };
  if (has(q, "scan", "photo", "when")) return { text: `Last scan: ${patient.lastScan}. Next scan: ${patient.nextScan}.` };
  if (has(q, "attention", "problem", "issue", "wrong", "check"))
    return flagged.length
      ? { text: flagged.map(([fdi, t]) => `${fdi}, ${toothName(Number(fdi)).toLowerCase()}: ${t.note}`).join("\n"), command: { tooth: Number(flagged[0][0]) } }
      : { text: `No teeth are flagged for ${first}. ${patient.reason}.` };
  return { text: "I can answer about problem teeth, the bite, roots, crowns, scans and next steps. You can also type a tooth number, such as 21." };
}
