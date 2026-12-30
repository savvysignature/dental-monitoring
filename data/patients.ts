import type { ToothRecord } from "../lib/teeth.ts";

export type PatientStatus = "urgent" | "review" | "missed" | "new" | "waiting" | "ontrack";

// In the order a dentist should deal with them.
export const patientStatuses: { id: PatientStatus; label: string }[] = [
  { id: "urgent", label: "Urgent" },
  { id: "review", label: "To review" },
  { id: "missed", label: "Missed scans" },
  { id: "new", label: "New records" },
  { id: "waiting", label: "Waiting for patient" },
  { id: "ontrack", label: "On track" },
];

export type Patient = {
  id: string;
  name: string;
  age: number;
  status: PatientStatus;
  reason: string;
  treatment: string;
  stage: string;
  lastScan: string;
  nextScan: string;
  teeth: Record<number, ToothRecord>;
  timeline: { when: string; what: string }[];
  steps: { what: string; when: "Urgent" | "Soon" | "Routine" }[];
  /** Tooth positions in the earlier sample photos, to show progress. */
  before?: Record<number, { turn: number; out: number }>;
};

// All patients are made up. Dates are relative so the demo never looks out of date.
export const patients: Patient[] = [
  {
    id: "omar-haddad",
    name: "Omar Haddad",
    age: 16,
    status: "urgent",
    reason: "Reported a loose bracket on the upper right second premolar",
    treatment: "Fixed braces",
    stage: "Month 8 of 18",
    lastScan: "Today, 07:15",
    nextScan: "In 7 days",
    teeth: {
      13: { status: "healthy", score: 82, note: "Bracket secure. Moving down into line." },
      11: { status: "healthy", score: 90, note: "Bracket secure. No plaque seen around it." },
      46: { status: "healthy", score: 76, note: "Light plaque around the band. Remind about cleaning." },
      15: { score: 34, status: "attention", label: "Loose bracket", note: "Bracket loose. Patient reports the wire is rubbing the cheek." },
      18: { status: "missing", note: "Not yet erupted." },
      28: { status: "missing", note: "Not yet erupted." },
      38: { status: "missing", note: "Not yet erupted." },
      48: { status: "missing", note: "Not yet erupted." },
    },
    steps: [
      { what: "Refit the bracket on tooth 15", when: "Urgent" },
      { what: "Send wax advice for the sore cheek", when: "Soon" },
      { what: "Remind about cleaning around the bands", when: "Routine" },
    ],
    before: { 13: { turn: 0.23, out: 0.64 }, 12: { turn: -0.26, out: -0.48 }, 22: { turn: 0.23, out: -0.4 }, 42: { turn: 0.23, out: 0.36 }, 31: { turn: -0.23, out: -0.32 } },
    timeline: [
      { when: "Today", what: "Photos received with a note about a loose bracket" },
      { when: "1 week ago", what: "Scan reviewed, all good" },
      { when: "5 weeks ago", what: "Archwire changed at the clinic" },
      { when: "8 months ago", what: "Braces fitted" },
    ],
  },
  {
    id: "sara-whitfield",
    name: "Sara Whitfield",
    age: 27,
    status: "review",
    reason: "New photos. Check aligner fit at the upper left canine",
    treatment: "Clear aligners",
    stage: "Aligner 6 of 14",
    lastScan: "Today, 08:02",
    nextScan: "In 7 days",
    teeth: {
      11: { status: "healthy", score: 92, note: "Tracking well." },
      33: { status: "healthy", score: 85, note: "Tracking well." },
      23: { score: 58, status: "attention", label: "Aligner gap", note: "Small gap between the aligner and the tooth at the last review." },
      46: { score: 88, status: "filling", note: "White filling, sound." },
      18: { status: "missing", note: "Extracted before treatment." },
      28: { status: "missing", note: "Extracted before treatment." },
    },
    steps: [
      { what: "Check the aligner gap at tooth 23", when: "Soon" },
      { what: "Consider 5 more days on aligner 6", when: "Soon" },
      { what: "Next photos in 7 days", when: "Routine" },
    ],
    before: { 23: { turn: -0.26, out: 0.64 }, 22: { turn: 0.26, out: -0.48 }, 12: { turn: -0.23, out: -0.36 }, 41: { turn: 0.26, out: 0.32 }, 32: { turn: -0.23, out: -0.28 } },
    timeline: [
      { when: "Today", what: "Photos received" },
      { when: "1 week ago", what: "Small gap noted at the upper left canine" },
      { when: "10 days ago", what: "Moved to aligner 6" },
      { when: "3 months ago", what: "Treatment started" },
    ],
  },
  {
    id: "maya-lindqvist",
    name: "Maya Lindqvist",
    age: 31,
    status: "review",
    reason: "New photos. No concerns at the last review",
    treatment: "Clear aligners",
    stage: "Aligner 11 of 18",
    lastScan: "Yesterday, 19:40",
    nextScan: "In 6 days",
    teeth: {
      11: { status: "healthy", score: 95, note: "Tracking well." },
      23: { status: "healthy", score: 91, note: "Tracking well." },
      43: { status: "healthy", score: 93, note: "Tracking well." },
      36: { score: 89, status: "filling", note: "White filling, sound." },
    },
    steps: [
      { what: "Approve the move to aligner 12", when: "Soon" },
      { what: "Next photos in 7 days", when: "Routine" },
    ],
    before: { 11: { turn: 0.21, out: 0.36 }, 21: { turn: -0.19, out: -0.28 }, 12: { turn: -0.26, out: -0.44 }, 43: { turn: 0.26, out: 0.48 }, 31: { turn: 0.23, out: -0.24 } },
    timeline: [
      { when: "Yesterday", what: "Photos received" },
      { when: "1 week ago", what: "Scan reviewed, all good" },
      { when: "2 weeks ago", what: "Moved to aligner 11" },
      { when: "5 months ago", what: "Treatment started" },
    ],
  },
  {
    id: "daniel-brooks",
    name: "Daniel Brooks",
    age: 19,
    status: "missed",
    reason: "Missed the last two weekly scans",
    treatment: "Fixed braces",
    stage: "Month 11 of 24",
    lastScan: "3 weeks ago",
    nextScan: "Overdue",
    teeth: {
      13: { status: "healthy", score: 74, note: "Last seen 3 weeks ago. Space still closing." },
      23: { status: "healthy", score: 77, note: "Last seen 3 weeks ago. Space still closing." },
      33: { status: "healthy", score: 71, note: "Last seen 3 weeks ago. Space still closing." },
      43: { status: "healthy", score: 73, note: "Last seen 3 weeks ago. Space still closing." },
      14: { status: "missing", note: "Extracted to make space before treatment." },
      24: { status: "missing", note: "Extracted to make space before treatment." },
      34: { status: "missing", note: "Extracted to make space before treatment." },
      44: { status: "missing", note: "Extracted to make space before treatment." },
    },
    steps: [
      { what: "Call about the two missed scans", when: "Soon" },
      { what: "Offer a clinic visit if photos are difficult", when: "Routine" },
    ],
    timeline: [
      { when: "1 week ago", what: "Scan missed" },
      { when: "2 weeks ago", what: "Scan missed" },
      { when: "3 weeks ago", what: "Scan reviewed, all good" },
      { when: "11 months ago", what: "Braces fitted" },
    ],
  },
  {
    id: "lina-moreau",
    name: "Lina Moreau",
    age: 24,
    status: "new",
    reason: "Broken front tooth. 3D scan and panoramic X-ray ready for planning",
    treatment: "Orthodontic assessment",
    stage: "Records taken",
    lastScan: "2 days ago, at the clinic",
    nextScan: "Not set",
    teeth: {
      21: { score: 18, status: "broken", label: "Broken tooth", note: "Over half the crown lost in a fall. Crown to be discussed." },
      31: { score: 55, status: "attention", note: "Lower front crowding.", move: { turn: -0.3, out: -0.8 } },
      32: { score: 52, status: "attention", note: "Lower front crowding.", move: { turn: 0.28, out: 0.1 } },
      41: { score: 49, status: "attention", label: "Crowding", note: "Lower front crowding.", move: { turn: 0.25, out: 0.8 } },
      42: { score: 51, status: "attention", note: "Lower front crowding.", move: { turn: -0.4, out: -0.9 } },
      26: { score: 87, status: "filling", note: "White filling, sound." },
      38: { status: "impacted", note: "Leaning towards the second molar on the panoramic X-ray." },
      48: { status: "impacted", note: "Leaning towards the second molar on the panoramic X-ray." },
    },
    steps: [
      { what: "Discuss a crown for tooth 21", when: "Urgent" },
      { what: "Plan for the lower front crowding", when: "Soon" },
      { what: "Assess the lower wisdom teeth", when: "Routine" },
    ],
    timeline: [
      { when: "2 days ago", what: "3D scan and panoramic X-ray taken at the clinic" },
      { when: "1 week ago", what: "First consultation after a fall" },
    ],
  },
  {
    id: "noah-bennett",
    name: "Noah Bennett",
    age: 42,
    status: "waiting",
    reason: "Broken back tooth. Cap planned, patient to confirm the visit",
    treatment: "Crown (cap)",
    stage: "Visit 1 of 3",
    lastScan: "4 days ago, at the clinic",
    nextScan: "Not set",
    teeth: {
      46: { score: 24, status: "broken", label: "Broken tooth", note: "Outer part of the crown broke on hard food. Root is sound, so a cap is planned." },
      36: { score: 84, status: "filling", note: "White filling, sound." },
      18: { status: "missing", note: "Extracted ten years ago." },
      28: { status: "missing", note: "Extracted ten years ago." },
    },
    steps: [
      { what: "Confirm the visit to fit the cap on tooth 46", when: "Urgent" },
      { what: "Choose the shade of the cap", when: "Soon" },
      { what: "Check the filling in tooth 36", when: "Routine" },
    ],
    timeline: [
      { when: "4 days ago", what: "3D scan and X-rays taken. Cap agreed for tooth 46" },
      { when: "5 days ago", what: "Called about a broken back tooth" },
    ],
  },
  {
    id: "isla-grant",
    name: "Isla Grant",
    age: 38,
    status: "ontrack",
    reason: "Cap fitted on the front tooth. Healing well",
    treatment: "Crown (cap)",
    stage: "Visit 3 of 3",
    lastScan: "2 days ago",
    nextScan: "In 6 months",
    teeth: {
      11: { score: 94, status: "crown", label: "Crown (cap)", note: "Ceramic cap fitted two weeks ago after the tooth broke. Bite and gum look good." },
      26: { score: 88, status: "filling", note: "White filling, sound." },
    },
    steps: [
      { what: "Check the cap on tooth 11 at the next visit", when: "Routine" },
      { what: "Suggest a night guard", when: "Routine" },
    ],
    timeline: [
      { when: "2 days ago", what: "Photos received. Gum around the cap looks healthy" },
      { when: "2 weeks ago", what: "Cap fitted on tooth 11" },
      { when: "4 weeks ago", what: "Tooth shaped and temporary cap placed" },
      { when: "5 weeks ago", what: "Front tooth broken in a cycling accident" },
    ],
  },
  {
    id: "grace-okafor",
    name: "Grace Okafor",
    age: 35,
    status: "ontrack",
    reason: "Retainer fits well",
    treatment: "Retainers",
    stage: "Month 4 of 12",
    lastScan: "4 days ago",
    nextScan: "In 24 days",
    teeth: {
      18: { status: "missing", note: "Extracted before treatment." },
      28: { status: "missing", note: "Extracted before treatment." },
      38: { status: "missing", note: "Extracted before treatment." },
      48: { status: "missing", note: "Extracted before treatment." },
    },
    steps: [{ what: "Next photos in 24 days", when: "Routine" }],
    timeline: [
      { when: "3 days ago", what: "Scan reviewed, all good" },
      { when: "4 months ago", what: "Aligner treatment finished, retainers fitted" },
    ],
  },
];
