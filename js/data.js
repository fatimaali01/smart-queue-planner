// Fixed clinic data.
// Times are minutes after midnight, so 9:30 is 570.

const STEP = 15;             // appointments start every 15 minutes
const DAY_START = 9 * 60;
const DAY_END = 16 * 60;
const ROOMS = 2;             // at the start, staff can change it in the app

const URGENT = 1, HIGH = 2, ROUTINE = 3;
const PRIORITY_NAMES = { 1: "Urgent", 2: "High", 3: "Routine" };

const SERVICES = [
  { id: 1, name: "General checkup", minutes: 30 },
  { id: 2, name: "Follow-up", minutes: 15 },
  { id: 3, name: "Dental", minutes: 45 },
  { id: 4, name: "Vaccination", minutes: 15 }
];

// start and end can be changed by staff in the app.
// blocked: times when the doctor cannot see anyone (lunch, absence)
const DOCTORS = [
  { id: 1, name: "Dr. Sara Khan", start: 540, end: 900, services: [1, 2, 4], blocked: [{ from: 780, to: 840 }] },
  { id: 2, name: "Dr. Ahmed Raza", start: 540, end: 960, services: [1, 2], blocked: [{ from: 780, to: 840 }] },
  { id: 3, name: "Dr. Nadia Malik", start: 600, end: 960, services: [3, 4], blocked: [{ from: 780, to: 840 }] }
];
