import assert from "node:assert/strict";
import test from "node:test";
import { patients } from "../data/patients.ts";
import { lowerRow, toothName, toUniversal, upperRow } from "./teeth.ts";

test("FDI converts to every US number once, with known teeth correct", () => {
  assert.deepEqual([18, 11, 21, 28, 38, 31, 41, 48].map(toUniversal), [1, 8, 9, 16, 17, 24, 25, 32]);
  assert.equal(new Set([...upperRow, ...lowerRow].map(toUniversal)).size, 32);
});

test("tooth names follow the quadrant", () => {
  assert.equal(toothName(23), "Upper left canine");
  assert.equal(toothName(15), "Upper right second premolar");
});

test("the chart rows run from the patient's right to left", () => {
  assert.deepEqual(upperRow.map(toUniversal), Array.from({ length: 16 }, (_, i) => i + 1));
  assert.deepEqual(lowerRow.map(toUniversal), Array.from({ length: 16 }, (_, i) => 32 - i));
});

test("sample patients have unique ids and real tooth numbers", () => {
  assert.equal(new Set(patients.map((p) => p.id)).size, patients.length);
  const known = new Set([...upperRow, ...lowerRow]);
  for (const p of patients) for (const fdi of Object.keys(p.teeth)) assert.ok(known.has(Number(fdi)), `${p.id} ${fdi}`);
});
