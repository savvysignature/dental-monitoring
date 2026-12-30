"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { usePortal } from "@/components/portal-state";
import { Sheet } from "@/components/sheet";
import type { NewPatient } from "@/lib/new-patient";
import { lowerRow, toothName, upperRow } from "@/lib/teeth";

const treatments = ["First assessment", "Crown (cap)", "Fixed braces", "Clear aligners", "Retainers", "General care"];
const problems: { id: NewPatient["problem"]; label: string }[] = [
  { id: "none", label: "None" }, { id: "broken", label: "Broken tooth" }, { id: "crown", label: "Has a cap" }, { id: "filling", label: "Filling" }, { id: "attention", label: "To check" },
];
// The 3D model has no wisdom teeth.
const teeth = [...upperRow, ...lowerRow].filter((fdi) => fdi % 10 !== 8);

export function AddPatient({ onClose }: { onClose: () => void }) {
  const { addPatient, say } = usePortal();
  const router = useRouter();
  const [problem, setProblem] = useState<NewPatient["problem"]>("none");

  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget), text = (key: string) => String(data.get(key) ?? "");
    const added = addPatient({ name: text("name"), age: Number(text("age")), phone: text("phone"), email: text("email"), address: text("address"), allergies: text("allergies"), treatment: text("treatment"), note: text("note"), problem, tooth: Number(text("tooth")) });
    say(`${added.name} is added.`);
    onClose();
    router.push(`/patients/${added.id}`);
  }

  return (
    <Sheet title="Add patient" onClose={onClose} foot={<button type="submit" form="add-patient" className="button wide">Add patient</button>}>
      <form id="add-patient" className="fields" onSubmit={save}>
        <p className="fine">Demo only. Use made-up details, never a real patient’s.</p>
        <label>Full name<input name="name" required maxLength={60} pattern=".*\S.*" title="Enter a name" autoComplete="off" /></label>
        <div className="pair">
          <label>Age<input name="age" type="number" inputMode="numeric" required min={0} max={120} /></label>
          <label>Phone<input name="phone" type="tel" required maxLength={20} pattern="[0-9+ ]{7,}" title="Use numbers and spaces only" placeholder="07700 900000" autoComplete="off" /></label>
        </div>
        <label>Email (optional)<input name="email" type="email" maxLength={80} autoComplete="off" /></label>
        <label>Address (optional)<input name="address" maxLength={100} autoComplete="off" /></label>
        <label>Treatment<select name="treatment">{treatments.map((t) => <option key={t}>{t}</option>)}</select></label>
        <div role="group" aria-labelledby="add-problem"><h3 id="add-problem">Tooth to record</h3>
          <div className="time-chips problems">{problems.map((p) => <button key={p.id} type="button" aria-pressed={problem === p.id} onClick={() => setProblem(p.id)}>{p.label}</button>)}</div>
        </div>
        {problem !== "none" && <label>Which tooth<select name="tooth" defaultValue={21}>{teeth.map((fdi) => <option key={fdi} value={fdi}>{fdi}, {toothName(fdi).toLowerCase()}</option>)}</select></label>}
        <label>Allergies (optional)<input name="allergies" maxLength={100} autoComplete="off" /></label>
        <label>Note (optional)<input name="note" maxLength={160} autoComplete="off" /></label>
      </form>
    </Sheet>
  );
}
