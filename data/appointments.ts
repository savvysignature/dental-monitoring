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
  { id: "nair", name: "Dr Priya Nair", role: "Gum specialist" },
];
export const treatments = ["Check-up", "Braces adjustment", "Bracket repair", "Aligner review", "Crown consultation", "Filling", "Scale and polish", "X-ray", "Crown fitting"];

export const appointments: Appointment[] = [
  { id: "A-1041", name: "Tom Ellis", treatment: "Braces adjustment", dentist: "hart", day: 0, start: 9, length: 1, status: "finished" },
  { id: "A-1042", patientId: "grace-king", name: "Grace King", treatment: "Check-up", dentist: "hart", day: 0, start: 10.5, length: 0.75, status: "inchair" },
  { id: "A-1043", patientId: "lily-moore", name: "Lily Moore", treatment: "Crown consultation", dentist: "hart", day: 0, start: 14.5, length: 1, status: "booked" },
  { id: "A-1044", name: "Nina Ray", treatment: "Filling", dentist: "carter", day: 0, start: 9.5, length: 1, status: "finished" },
  { id: "A-1045", name: "John Price", treatment: "Check-up", dentist: "carter", day: 0, start: 11, length: 0.75, status: "booked" },
  { id: "A-1046", patientId: "adam-khan", name: "Adam Khan", treatment: "Bracket repair", dentist: "carter", day: 0, start: 15.5, length: 0.75, status: "booked" },
  { id: "A-1047", name: "Ella Marsh", treatment: "Scale and polish", dentist: "nair", day: 0, start: 10, length: 1, status: "finished" },
  { id: "A-1048", name: "Harry Lane", treatment: "Scale and polish", dentist: "nair", day: 0, start: 12, length: 0.75, status: "cancelled" },
  { id: "A-1049", patientId: "daniel-brooks", name: "Daniel Brooks", treatment: "Scale and polish", dentist: "nair", day: 0, start: 14, length: 1, status: "booked" },
  { id: "A-1050", patientId: "maya-lee", name: "Maya Lee", treatment: "Aligner review", dentist: "hart", day: 1, start: 9.5, length: 0.75, status: "booked" },
  { id: "A-1051", name: "Ali Shah", treatment: "Filling", dentist: "carter", day: 1, start: 11, length: 1, status: "booked" },
  { id: "A-1052", patientId: "sara-white", name: "Sara White", treatment: "Aligner review", dentist: "hart", day: 2, start: 11, length: 0.75, status: "booked" },
  { id: "A-1053", patientId: "noah-green", name: "Noah Green", treatment: "Crown fitting", dentist: "carter", day: 6, start: 14, length: 1, status: "booked" },
  { id: "A-1031", patientId: "noah-green", name: "Noah Green", treatment: "Crown consultation", dentist: "carter", day: -4, start: 11, length: 1, status: "finished" },
  { id: "A-1025", patientId: "emma-grant", name: "Emma Grant", treatment: "Crown fitting", dentist: "carter", day: -14, start: 10, length: 1, status: "finished" },
  { id: "A-1021", patientId: "adam-khan", name: "Adam Khan", treatment: "Braces adjustment", dentist: "hart", day: -35, start: 16, length: 0.75, status: "finished" },
  { id: "A-1034", patientId: "lily-moore", name: "Lily Moore", treatment: "X-ray", dentist: "carter", day: -2, start: 10, length: 0.5, status: "finished" },
  { id: "A-1029", patientId: "lily-moore", name: "Lily Moore", treatment: "Check-up", dentist: "hart", day: -7, start: 14, length: 0.75, status: "finished" },
  { id: "A-1012", patientId: "daniel-brooks", name: "Daniel Brooks", treatment: "Braces adjustment", dentist: "hart", day: -49, start: 15, length: 0.75, status: "finished" },
];
