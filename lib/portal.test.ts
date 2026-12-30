import assert from "node:assert/strict";
import test from "node:test";
import { appointments } from "../data/appointments.ts";
import { details } from "../data/details.ts";
import { patients } from "../data/patients.ts";
import { answer, questions } from "./assistant.ts";
import { addDays, clash, dayLoad, fillDiary, mondayOf, monthGrid, progress, slotsPerDay } from "./clinic.ts";
import { makePatient } from "./new-patient.ts";
import { heights } from "./relief.ts";

const lina = patients.find((p) => p.id === "lina-moreau")!, maya = patients.find((p) => p.id === "maya-lindqvist")!;

test("the assistant answers from the record and moves the 3D view", () => {
  assert.match(answer("What needs attention?", lina).text, /^21, upper left central incisor/);
  assert.deepEqual(answer("What needs attention?", lina).command, { tooth: 21 });
  assert.match(answer("What needs attention?", maya).text, /No teeth are flagged/);
  assert.equal(answer("tell me about 46", maya).command?.tooth, 46);
  assert.equal(answer("fit a crown", lina).command?.crown, "fitted");
  assert.equal(answer("fit a crown", maya).command, undefined);
  assert.deepEqual(answer("show the cap", patients.find((p) => p.id === "isla-grant")!).command, { crown: "fitted", tooth: 11 });
  assert.equal(answer("is the bite aligned?", maya).command?.contacts, true);
  assert.match(answer("hello", maya).text, /^I can answer/);
  for (const q of questions) assert.doesNotMatch(answer(q, maya).text, /^I can answer/, q);
});

test("photo depth brings teeth in front of gums and cuts away the dark", () => {
  const w = 60, h = 30, data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const colour = y < 6 ? [8, 5, 5] : y < 16 ? [190, 90, 95] : [235, 230, 220];
    data.set([...colour, 255], (y * w + x) * 4);
  }
  const { height, solid } = heights(data, w, h), at = (x: number, y: number) => y * w + x;
  assert.ok(height[at(30, 24)] > height[at(30, 11)]);
  assert.ok(solid[at(30, 1)] < 0.5 && solid[at(30, 24)] > 0.5);
  assert.ok(height.every((v) => v >= 0 && v <= 1));
});

test("a flat or black photo does not break the depth step", () => {
  const { height } = heights(new Uint8ClampedArray(20 * 10 * 4), 20, 10);
  assert.ok(height.every(Number.isFinite));
});

test("the sample diary has no clashes, and new bookings are checked", () => {
  for (const a of appointments) if (a.status !== "cancelled") assert.equal(clash(appointments, a), "", a.id);
  const base = { id: "new", dentist: "hart", day: 0, length: 0.5 };
  assert.match(clash(appointments, { ...base, start: 9.5 }), /Tom Ellery is already booked 09:00 to 10:00/);
  assert.equal(clash(appointments, { ...base, start: 10 }), "");
  assert.match(clash(appointments, { ...base, start: 12.75 }), /break/);
  assert.match(clash(appointments, { ...base, start: 17 }), /open from/);
  assert.equal(clash(appointments, { ...base, dentist: "nair", start: 12 }), "", "a cancelled time is free again");
});

test("the month view starts on Monday and never overfills a day", () => {
  const grid = monthGrid(2026, 11);
  assert.equal(grid.findIndex(Boolean), 1);
  assert.equal(grid.filter(Boolean).length, 31);
  assert.equal(grid.length % 7, 0);
  const today = new Date(2026, 11, 30);
  for (let d = -60; d < 60; d++) { const l = dayLoad(addDays(today, d), today, fillDiary(today, appointments)); assert.ok(l.booked >= 0 && l.booked <= slotsPerDay, String(d)); }
});

test("every sample patient has contact details", () => {
  for (const p of patients) assert.ok(details[p.id], p.id);
});

test("an added patient gets a full record, with the tooth that was chosen", () => {
  const form = { name: "  Test   Person ", age: 30, phone: "07700 900001", email: "", address: "", allergies: "", treatment: "Crown (cap)", note: "", problem: "broken" as const, tooth: 46 };
  const { patient, details: more } = makePatient(form, 1);
  assert.equal(patient.name, "Test Person");
  assert.equal(patient.teeth[46].status, "broken");
  assert.match(patient.reason, /46, lower right first molar/);
  assert.equal(more.email, "Not given");
  assert.equal(answer("broken tooth", patient).command?.tooth, 46);
  assert.deepEqual(makePatient({ ...form, problem: "none" }, 2).patient.teeth, {});
});

test("treatment progress reads the stage text", () => {
  assert.equal(progress("Month 8 of 16"), 0.5);
  assert.equal(progress("Records taken"), null);
});

test("the filled diary keeps written appointments, rests on Sundays and never double-books", () => {
  const today = new Date(2026, 11, 30), diary = fillDiary(today, appointments);
  assert.deepEqual(diary.slice(0, appointments.length), appointments);
  assert.deepEqual(diary, fillDiary(today, appointments), "the same every time");
  assert.equal(new Set(diary.map((a) => a.id)).size, diary.length);
  for (let d = -70; d <= 100; d++) {
    const day = diary.filter((a) => a.day === d);
    if (addDays(today, d).getDay() === 0) assert.equal(day.length, appointments.filter((a) => a.day === d).length, `Sunday ${d}`);
    else assert.ok(day.some((a) => a.status !== "cancelled"), `empty ${d}`);
    for (const a of day) if (a.status !== "cancelled") assert.equal(clash(day, a), "", a.id);
    if (d !== 0) assert.equal(new Set(day.map((a) => a.name)).size, day.length, `someone comes twice on day ${d}`);
  }
});

test("weeks start on Monday, on a Sunday too", () => {
  assert.equal(mondayOf(new Date(2026, 11, 30)).getDate(), 28);
  assert.equal(mondayOf(new Date(2026, 11, 27)).getDate(), 21);
});
