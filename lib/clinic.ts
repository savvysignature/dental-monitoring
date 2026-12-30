import type { Appointment } from "../data/appointments.ts";

export const opens = 9, closes = 17, breakFrom = 13, breakTo = 14;
export const slotsPerDay = 42; // three people, seven working hours, half-hour slots

export const clock = (hours: number) => `${String(Math.floor(hours)).padStart(2, "0")}:${String(Math.round((hours % 1) * 60)).padStart(2, "0")}`;
export const span = (a: Pick<Appointment, "start" | "length">) => `${clock(a.start)} to ${clock(a.start + a.length)}`;

export function addDays(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}
export const formatDay = (date: Date) => date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

type Slot = Pick<Appointment, "id" | "dentist" | "day" | "start" | "length">;

/** Why a time cannot be used, or an empty string when it is free. */
export function clash(all: Appointment[], wanted: Slot) {
  const end = wanted.start + wanted.length;
  if (wanted.start < opens || end > closes) return `The clinic is open from ${clock(opens)} to ${clock(closes)}.`;
  if (wanted.start < breakTo && end > breakFrom) return `That time runs into the break, ${clock(breakFrom)} to ${clock(breakTo)}.`;
  const other = all.find((a) => a.id !== wanted.id && a.status !== "cancelled" && a.dentist === wanted.dentist && a.day === wanted.day && a.start < end && a.start + a.length > wanted.start);
  return other ? `${other.name} is already booked ${span(other)}.` : "";
}

/** Whole days from today to a date, whatever the clocks do in between. */
export const daysFrom = (today: Date, date: Date) => Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 864e5);
/** The Monday of the week a date falls in. */
export const mondayOf = (date: Date) => addDays(date, -((date.getDay() + 6) % 7));

/** How full a day is. The clinic is shut on Sundays unless something is booked. */
export function dayLoad(date: Date, today: Date, all: Appointment[]) {
  const days = daysFrom(today, date), listed = all.filter((a) => a.day === days), kept = listed.filter((a) => a.status !== "cancelled");
  return { days, closed: date.getDay() === 0 && !listed.length, listed, count: kept.length, booked: Math.round(kept.reduce((n, a) => n + a.length * 2, 0)), cancelled: listed.length - kept.length };
}

const people = ["Tom Ellery", "Nadia Rahimi", "Jon Pryce", "Ella Marsh", "Hugo Laurent", "Tariq Aziz", "Beth Nolan", "Samir Patel", "Chloe Hughes", "Owen Clarke", "Ines Duarte", "Leo Fischer", "Amy Rowe", "Yusuf Kaya", "Freya Lund", "Marcus Hale"];
const work: Record<string, string[]> = { hart: ["Braces adjustment", "Aligner review", "Check-up"], carter: ["Filling", "Check-up", "X-ray", "Crown consultation"], nair: ["Scale and polish"] };

/** Adds made-up appointments around the hand-written ones, so past and coming weeks look like a real clinic. */
export function fillDiary(today: Date, written: Appointment[]) {
  const diary = [...written];
  for (let day = -70; day <= 100; day++) {
    const date = addDays(today, day);
    if (day === 0 || date.getDay() === 0) continue;
    // The same date always gives the same day.
    let seed = date.getFullYear() * 400 + date.getMonth() * 31 + date.getDate();
    const pick = (n: number) => { seed = (seed * 16807 + 11) % 2147483647; return seed % n; };
    const listed = written.filter((a) => a.day === day), last = date.getDay() === 6 ? breakFrom : closes;
    // Nobody comes twice in a day.
    const taken = new Set(listed.map((a) => a.name)), free = people.filter((n) => !taken.has(n)), first = pick(free.length);
    let met = 0;
    for (const dentist of Object.keys(work)) {
      let wanted = Math.max(1, 3 + pick(3) - Math.max(0, Math.floor(day / 9)));
      for (let start = opens + pick(3) / 2; start < last && wanted > 0; start += 0.5) {
        const a: Appointment = { id: `S${day}-${dentist}-${start}`, name: free[(first + met) % free.length], treatment: work[dentist][pick(work[dentist].length)], dentist, day, start, length: [0.5, 0.75, 1][pick(3)], status: pick(11) === 0 ? "cancelled" : day < 0 ? "finished" : "booked" };
        if (start + a.length > last || clash(listed, a)) continue;
        listed.push(a);
        diary.push(a);
        met++;
        wanted--;
        start += Math.ceil(a.length * 2) / 2 - 0.5 + pick(3) / 2;
      }
    }
  }
  return diary;
}

/** The weeks of a month, Monday first, with empty places before and after. */
export function monthGrid(year: number, month: number) {
  const lead = (new Date(year, month, 1).getDay() + 6) % 7, count = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => new Date(year, month, i + 1))];
  while (cells.length % 7) cells.push(null);
  return cells;
}

/** "Aligner 6 of 14" as a share from 0 to 1, or null when the stage has no count. */
export function progress(stage: string) {
  const [, done, all] = stage.match(/(\d+) of (\d+)/) ?? [];
  return all ? Number(done) / Number(all) : null;
}
