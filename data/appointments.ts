export type AppointmentStatus = "finished" | "inchair" | "booked" | "cancelled";
export const appointmentStatuses: Record<AppointmentStatus, string> = { booked: "Booked", inchair: "In chair", finished: "Finished", cancelled: "Cancelled" };

export type Appointment = {
  id: string;
  /** Only patients with a full sample record have this. */
  patientId?: string;
  name: string;
  treatment: string;
  dentist: string;
  /** Days from today, so the demo always has a full diary. */
  day: number;
  /** Hours on a 24-hour clock: 9.5 is 09:30. */
  start: number;
  length: number;
  status: AppointmentStatus;
};

export const dentists = [
  { id: "hart", name: "Dr Amelia Hart", role: "Orthodontist" },
  { id: "carter", name: "Dr Ben Carter", role: "Dentist" },
  { id: "nair", name: "Priya Nair", role: "Hygienist" },
];
export const treatments = ["Check-up", "Braces adjustment", "Bracket repair", "Aligner review", "Crown consultation", "Filling", "Scale and polish", "X-ray"];

export const appointments: Appointment[] = [
  { id: "A-1041", name: "Tom Ellery", treatment: "Braces adjustment", dentist: "hart", day: 0, start: 9, length: 1, status: "finished" },
  { id: "A-1042", patientId: "grace-okafor", name: "Grace Okafor", treatment: "Check-up", dentist: "hart", day: 0, start: 10.5, length: 0.75, status: "inchair" },
  { id: "A-1043", patientId: "lina-moreau", name: "Lina Moreau", treatment: "Crown consultation", dentist: "hart", day: 0, start: 14.5, length: 1, status: "booked" },
  { id: "A-1044", name: "Nadia Rahimi", treatment: "Filling", dentist: "carter", day: 0, start: 9.5, length: 1, status: "finished" },
  { id: "A-1045", name: "Jon Pryce", treatment: "Check-up", dentist: "carter", day: 0, start: 11, length: 0.75, status: "booked" },
  { id: "A-1046", patientId: "omar-haddad", name: "Omar Haddad", treatment: "Bracket repair", dentist: "carter", day: 0, start: 15.5, length: 0.75, status: "booked" },
  { id: "A-1047", name: "Ella Marsh", treatment: "Scale and polish", dentist: "nair", day: 0, start: 10, length: 1, status: "finished" },
  { id: "A-1048", name: "Hugo Laurent", treatment: "Scale and polish", dentist: "nair", day: 0, start: 12, length: 0.75, status: "cancelled" },
  { id: "A-1049", patientId: "daniel-brooks", name: "Daniel Brooks", treatment: "Scale and polish", dentist: "nair", day: 0, start: 14, length: 1, status: "booked" },
  { id: "A-1050", patientId: "maya-lindqvist", name: "Maya Lindqvist", treatment: "Aligner review", dentist: "hart", day: 1, start: 9.5, length: 0.75, status: "booked" },
  { id: "A-1051", name: "Tariq Aziz", treatment: "Filling", dentist: "carter", day: 1, start: 11, length: 1, status: "booked" },
  { id: "A-1052", patientId: "sara-whitfield", name: "Sara Whitfield", treatment: "Aligner review", dentist: "hart", day: 2, start: 11, length: 0.75, status: "booked" },
  { id: "A-1021", patientId: "omar-haddad", name: "Omar Haddad", treatment: "Braces adjustment", dentist: "hart", day: -35, start: 16, length: 0.75, status: "finished" },
  { id: "A-1034", patientId: "lina-moreau", name: "Lina Moreau", treatment: "X-ray", dentist: "carter", day: -2, start: 10, length: 0.5, status: "finished" },
  { id: "A-1029", patientId: "lina-moreau", name: "Lina Moreau", treatment: "Check-up", dentist: "hart", day: -7, start: 14, length: 0.75, status: "finished" },
  { id: "A-1012", patientId: "daniel-brooks", name: "Daniel Brooks", treatment: "Braces adjustment", dentist: "hart", day: -49, start: 15, length: 0.75, status: "finished" },
];

/** Photo sets received, oldest first. The last day and the last week are the current ones. */
export const scansReceived = {
  week: { latest: [14, 19, 17, 23, 21, 26, 24], before: [12, 15, 17, 14, 18, 20, 16] },
  month: { latest: [96, 108, 112, 144], before: [88, 92, 97, 101] },
};
