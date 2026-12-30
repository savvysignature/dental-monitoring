export type QA = { q: string; a: string };
export type Details = { phone: string; email: string; address: string; note: string; medical: QA[]; habits: QA[] };

const habits = (visit: string, brush: string, floss: string, mouthwash: string): QA[] => [
  { q: "Last dental visit", a: visit },
  { q: "Brushing", a: brush },
  { q: "Flossing", a: floss },
  { q: "Mouthwash", a: mouthwash },
];
const medical = (allergies: string, medicines: string, conditions: string): QA[] => [
  { q: "Allergies", a: allergies },
  { q: "Medicines", a: medicines },
  { q: "Conditions", a: conditions },
];

// All made up. Phone numbers come from the ranges Ofcom keeps for drama, and emails use example.com.
export const details: Record<string, Details> = {
  "omar-haddad": { phone: "07700 900142", email: "omar@example.com", address: "14 Mill Lane, Bristol", note: "Prefers messages after school, not calls.", medical: medical("None", "None", "None"), habits: habits("5 weeks ago", "Twice a day", "Sometimes", "Yes") },
  "sara-whitfield": { phone: "07700 900318", email: "sara@example.com", address: "8 Harbour View, Bristol", note: "Travels for work. Check the time zone before booking.", medical: medical("Penicillin", "None", "None"), habits: habits("3 months ago", "Twice a day", "Daily", "No") },
  "maya-lindqvist": { phone: "07700 900275", email: "maya@example.com", address: "51 Park Row, Bath", note: "Very consistent with weekly photos.", medical: medical("None", "None", "None"), habits: habits("5 months ago", "Twice a day", "Daily", "Yes") },
  "daniel-brooks": { phone: "07700 900486", email: "daniel@example.com", address: "3 Orchard Close, Keynsham", note: "Has moved to university. Confirm the new address.", medical: medical("None", "Inhaler", "Mild asthma"), habits: habits("7 weeks ago", "Once a day", "Rarely", "No") },
  "lina-moreau": { phone: "07700 900631", email: "lina@example.com", address: "22 Queen Square, Bristol", note: "Nervous about treatment. Allow extra time.", medical: medical("Latex", "None", "None"), habits: habits("2 days ago", "Twice a day", "Sometimes", "Yes") },
  "noah-bennett": { phone: "07700 900827", email: "noah@example.com", address: "17 Station Road, Bristol", note: "Eats on the left side for now.", medical: medical("None", "None", "None"), habits: habits("4 days ago", "Twice a day", "Rarely", "No") },
  "isla-grant": { phone: "07700 900964", email: "isla@example.com", address: "40 Chapel Street, Bath", note: "Very happy with the new cap.", medical: medical("None", "None", "None"), habits: habits("2 weeks ago", "Twice a day", "Daily", "Yes") },
  "grace-okafor": { phone: "07700 900759", email: "grace@example.com", address: "9 Victoria Terrace, Bath", note: "Finished aligners. Wears retainers at night.", medical: medical("None", "None", "None"), habits: habits("4 months ago", "Twice a day", "Daily", "No") },
};
