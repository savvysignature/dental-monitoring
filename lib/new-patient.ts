import type { Details } from "../data/details.ts";
import type { Patient } from "../data/patients.ts";
import { toothName, type ToothRecord } from "./teeth.ts";

export type NewPatient = { name: string; age: number; phone: string; email: string; address: string; allergies: string; treatment: string; note: string; problem: "none" | "broken" | "crown" | "filling" | "attention"; tooth: number };

const findings: Record<Exclude<NewPatient["problem"], "none">, { record: ToothRecord; reason: string; step: Patient["steps"][number] }> = {
  broken: { record: { status: "broken", label: "Broken tooth", note: "Recorded as broken when the patient was added." }, reason: "Broken tooth. A crown (cap) can be planned", step: { what: "Discuss a crown (cap)", when: "Urgent" } },
  crown: { record: { status: "crown", label: "Crown (cap)", note: "Crown already in place when the patient was added." }, reason: "Has a crown (cap)", step: { what: "Check the crown at the first visit", when: "Routine" } },
  filling: { record: { status: "filling", label: "Filling", note: "Filling already in place when the patient was added." }, reason: "Has a filling", step: { what: "Check the filling at the first visit", when: "Routine" } },
  attention: { record: { status: "attention", label: "To check", note: "Marked to check when the patient was added." }, reason: "Tooth to check", step: { what: "Check the tooth", when: "Soon" } },
};

/** Turns the "Add patient" form into a full record, so every screen can show it. */
export function makePatient(form: NewPatient, number: number): { patient: Patient; details: Details } {
  const text = (value: string) => value.trim().replace(/\s+/g, " ");
  const found = form.problem === "none" ? null : findings[form.problem];
  return {
    patient: {
      id: `new-${number}`, name: text(form.name), age: form.age, status: "waiting", treatment: form.treatment, stage: "New patient", lastScan: "None yet", nextScan: "Not set",
      reason: found ? `${found.reason}: ${form.tooth}, ${toothName(form.tooth).toLowerCase()}` : "New patient. Book a first visit",
      teeth: found ? { [form.tooth]: found.record } : {},
      steps: [...(found ? [{ ...found.step, what: `${found.step.what}, tooth ${form.tooth}` }] : []), { what: "Book the first visit", when: "Soon" }],
      timeline: [{ when: "Just now", what: "Patient added" }],
    },
    details: {
      phone: text(form.phone), email: text(form.email) || "Not given", address: text(form.address) || "Not given", note: text(form.note),
      medical: [{ q: "Allergies", a: text(form.allergies) || "Not asked yet" }, { q: "Medicines", a: "Not asked yet" }, { q: "Conditions", a: "Not asked yet" }],
      habits: [{ q: "Last dental visit", a: "Not asked yet" }, { q: "Brushing", a: "Not asked yet" }, { q: "Flossing", a: "Not asked yet" }, { q: "Mouthwash", a: "Not asked yet" }],
    },
  };
}
