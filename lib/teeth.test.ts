import assert from "node:assert/strict";
import test from "node:test";
import { patients } from "../data/patients.ts";
import { placedTeeth, toothName, toUniversal } from "./teeth.ts";

test("FDI converts to every US number once, with known teeth correct", () => {
  assert.deepEqual([18, 11, 21, 28, 38, 31, 41, 48].map(toUniversal), [1, 8, 9, 16, 17, 24, 25, 32]);
  assert.equal(new Set(placedTeeth.map((t) => toUniversal(t.fdi))).size, 32);
});

test("tooth names follow the quadrant", () => {
  assert.equal(toothName(23), "Upper left canine");
  assert.equal(toothName(15), "Upper right second premolar");
});

test("the patient's right is drawn on the left", () => {
  for (const t of placedTeeth) assert.equal(t.x < 175, [1, 4].includes(Math.floor(t.fdi / 10)), String(t.fdi));
});

test("sample patients have unique ids and real tooth numbers", () => {
  assert.equal(new Set(patients.map((p) => p.id)).size, patients.length);
  const known = new Set(placedTeeth.map((t) => t.fdi));
  for (const p of patients) for (const fdi of Object.keys(p.teeth)) assert.ok(known.has(Number(fdi)), `${p.id} ${fdi}`);
});
