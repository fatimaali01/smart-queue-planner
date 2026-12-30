// Fixed clinic data and the sample patients.
// Times are minutes after midnight, so 9:30 is 570.

const STEP = 15;             // appointments start every 15 minutes
const DAY_START = 9 * 60;
const DAY_END = 16 * 60;
const ROOMS = 2;             // 3 doctors share 2 rooms

const URGENT = 1, HIGH = 2, ROUTINE = 3;
const PRIORITY_NAMES = { 1: "Urgent", 2: "High", 3: "Routine" };

const SERVICES = [
  { id: 1, name: "General checkup", minutes: 30 },
  { id: 2, name: "Follow-up", minutes: 15 },
  { id: 3, name: "Dental", minutes: 45 },
  { id: 4, name: "Vaccination", minutes: 15 }
];

// blocked: times when the doctor cannot see anyone (lunch, absence)
const DOCTORS = [
  { id: 1, name: "Dr. Sara Khan", start: 540, end: 900, services: [1, 2, 4], blocked: [{ from: 780, to: 840 }] },
  { id: 2, name: "Dr. Ahmed Raza", start: 540, end: 960, services: [1, 2], blocked: [{ from: 780, to: 840 }] },
  { id: 3, name: "Dr. Nadia Malik", start: 600, end: 960, services: [3, 4], blocked: [{ from: 780, to: 840 }] }
];

const SAMPLE_NAMES = ["Ayesha", "Bilal", "Sana", "Usman", "Zainab", "Hassan", "Mariam", "Ali",
  "Iqra", "Hamza", "Noor", "Saad", "Laiba", "Danish", "Hira", "Omar", "Rabia", "Taha", "Anum",
  "Fahad", "Mehwish", "Junaid", "Kiran", "Waleed", "Sidra", "Imran", "Amna", "Rehan", "Nida", "Kashif"];

// Random numbers that repeat for the same seed, so results can be reproduced.
function makeRandom(seed) {
  let value = seed * 7919 + 17;
  return function () {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}

function pick(list, random) {
  return list[Math.floor(random() * list.length)];
}

// Makes a list of invented requests. No real patient data is used.
function sampleRequests(count, seed) {
  const random = makeRandom(seed);
  const requests = [];
  while (requests.length < count) {
    const i = requests.length;
    const service = pick([SERVICES[0], SERVICES[0], SERVICES[1], SERVICES[2], SERVICES[3]], random);
    const priority = pick([1, 1, 2, 2, 2, 3, 3, 3, 3, 3], random);
    // Urgent patients have short windows, routine patients are flexible.
    const length = pick({ 1: [60, 90, 120], 2: [90, 120, 180], 3: [180, 240, 420] }[priority], random);
    const starts = (DAY_END - DAY_START - length) / 30 + 1;
    const from = DAY_START + Math.floor(random() * starts) * 30;
    const able = DOCTORS.filter(d => d.services.includes(service.id));
    const request = {
      id: i + 1,
      name: SAMPLE_NAMES[i % SAMPLE_NAMES.length],
      serviceId: service.id,
      minutes: service.minutes,
      priority,
      from,
      to: from + length,
      doctorId: random() < 0.2 ? pick(able, random).id : null,
      arrival: i + 1
    };
    // Skip requests nobody could ever meet, for example only during lunch.
    if (getDomain(request, { doctors: DOCTORS }).length > 0) requests.push(request);
  }
  return requests;
}
