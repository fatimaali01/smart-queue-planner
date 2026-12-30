// The local database. Everything is kept in the browser's localStorage as one
// JSON object, so it stays after the page is closed.

const DB_KEY = "smartqueue";
let db = null;

function emptyDb() {
  return {
    users: [],      // { id, name, email, role, salt, hash }
    requests: [],   // { id, userId, date, name, serviceId, minutes, priority, reason, from, to, doctorId, arrival }
    plans: {},      // date -> { requestId: { doctorId, start } }
    absences: [],   // { id, date, doctorId, from, to }
    settings: null, // { rooms, hours: { doctorId: { start, end } } }, null = as in data.js
    log: [],        // { date, time, title, reason, changes }
    nextId: 1
  };
}

function saveDb() {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function newId() {
  return db.nextId++;
}

// Loads the database, or creates an empty one with two demo accounts.
async function loadDb() {
  const saved = localStorage.getItem(DB_KEY);
  if (saved) {
    db = JSON.parse(saved);
    return;
  }
  await resetDb();
}

// Back to the start: no patients, default hours and rooms, two demo accounts.
async function resetDb() {
  db = emptyDb();
  await addUser("Clinic Staff", "staff@clinic.test", "staff1234", "staff");
  await addUser("Ayesha Noor", "patient@clinic.test", "patient1234", "patient");
  saveDb();
}

// dayText(0) is today and dayText(1) is tomorrow, like "2026-12-31"
function dayText(daysFromToday) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
