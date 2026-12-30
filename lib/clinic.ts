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

/** Sample diary totals for the month view. Today uses the real demo diary. */
export function dayLoad(date: Date, today: Date, all: Appointment[]) {
  const days = Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 864e5);
  const listed = all.filter((a) => a.day === days);
  if (date.getDay() === 0 && !listed.length) return { days, closed: true, booked: 0, cancelled: 0 };
  if (days === 0) {
    const kept = listed.filter((a) => a.status !== "cancelled");
    return { days, closed: false, booked: Math.round(kept.reduce((n, a) => n + a.length * 2, 0)), cancelled: listed.length - kept.length };
  }
  const steady = (date.getDate() * 7 + date.getMonth() * 13 + date.getDay() * 5) % 17;
  return { days, closed: false, booked: Math.max(6, (days < 0 ? 24 : 22 - Math.min(14, days)) + steady - 6), cancelled: days < 0 ? steady % 4 : 0 };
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
