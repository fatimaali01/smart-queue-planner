// Connects the database to the agent. Every change to a day goes through
// replan(), so the plan on screen is always the agent's latest decision.

function requestsOn(date) {
  return db.requests.filter(r => r.date === date);
}

function planOn(date) {
  return db.plans[date] || {};
}

// ---------- HOURS AND ROOMS ----------
function roomCount() {
  return db.settings ? db.settings.rooms : ROOMS;
}

// The doctors with the working hours that staff have set
function clinicDoctors() {
  return DOCTORS.map(d => db.settings ? { ...d, ...db.settings.hours[d.id] } : d);
}

// Saves the settings and repairs every future day. Returns all changes.
function saveSettings(settings) {
  db.settings = settings;
  const dates = [...new Set(db.requests.map(r => r.date))].filter(date => date > dayText(0)).sort();
  // Several days can change, so the date is added to the name.
  const changes = dates.flatMap(date => replan(date, "Hours or rooms changed").changes
    .map(c => ({ ...c, name: `${c.name}, ${shortDate(date)}` })));
  saveDb();
  return changes;
}

// What the agent can "see" for one day
function buildProblem(date, extraAbsence) {
  const absences = db.absences.filter(a => a.date === date);
  if (extraAbsence) absences.push(extraAbsence);
  const doctors = clinicDoctors().map(d => ({
    ...d,
    blocked: [...d.blocked, ...absences.filter(a => a.doctorId === d.id)]
  }));
  return { doctors, requests: requestsOn(date), rooms: roomCount(), current: planOn(date) };
}

// Used for bookings, cancellations and returning doctors: the careful repair.
function replan(date, title) {
  const decision = decide(buildProblem(date), false);
  savePlan(date, title, decision, decision.reason);
  return decision;
}

// option has a plan and its list of changes
function savePlan(date, title, option, reason) {
  for (const r of requestsOn(date)) updateNotice(r, planOn(date)[r.id], option.plan[r.id]);
  db.plans[date] = option.plan;
  db.log.unshift({
    date, title, reason, changes: option.changes.map(changeText),
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  });
  db.log = db.log.slice(0, 100);
  saveDb();
}

// A patient must be told when a confirmed time changes, or when they leave the
// waiting list. The notice stays until the patient or staff confirm it.
function updateNotice(request, old, now) {
  const isNew = !old && !request.planned; // first answer, shown right after booking
  request.planned = true;
  if (isNew || sameSlot(old, now) || (!old && !now)) return;
  // If they were not told about an earlier change, keep the time they know.
  const known = request.notice ? request.notice.old : old || null;
  if (sameSlot(known, now) || (!known && !now)) delete request.notice;
  else request.notice = { old: known, now: now || null };
}

function noticesOn(date) {
  return requestsOn(date).filter(r => r.notice);
}

function confirmNotice(id) {
  delete db.requests.find(r => r.id === id).notice;
  saveDb();
}

// Priority rules for patients who book online. Only staff can mark "urgent".
function priorityFor(age) {
  if (age >= 65) return { priority: HIGH, reason: "Aged 65 or over" };
  if (age <= 5) return { priority: HIGH, reason: "Aged 5 or under" };
  return { priority: ROUTINE, reason: "Standard booking" };
}

// Returns an error message, or "" when the request can be sent to the agent.
function checkRequest(request) {
  const service = SERVICES.find(s => s.id === request.serviceId);
  if (!/^[\p{L} .'-]{2,40}$/u.test(request.name)) return "Enter the patient's name using letters only.";
  if (!request.date || request.date < dayText(1)) return "Choose tomorrow or a later date.";
  if (request.date > dayText(30)) return "Bookings open 30 days ahead. Choose an earlier date.";
  if (request.to - request.from < service.minutes) {
    return `${service.name} takes ${service.minutes} minutes. Choose a longer time range.`;
  }
  const same = requestsOn(request.date).some(r => r.name.toLowerCase() === request.name.toLowerCase());
  if (same) return `${request.name} already has a request on this day.`;
  if (request.doctorId) {
    const doctor = DOCTORS.find(d => d.id === request.doctorId);
    if (!doctor.services.includes(service.id)) return `${doctor.name} does not offer ${service.name.toLowerCase()}.`;
  }
  const possible = getDomain({ ...request, minutes: service.minutes }, { doctors: clinicDoctors() });
  if (possible.length === 0) return "No doctor works at that time for this service. Choose a longer time range.";
  return "";
}

function addRequest(request) {
  const service = SERVICES.find(s => s.id === request.serviceId);
  const id = newId();
  db.requests.push({ ...request, id, arrival: id, minutes: service.minutes });
  return { id, decision: replan(request.date, `${request.name} asked for an appointment`) };
}

// The patient agreed to see another doctor.
function acceptAnyDoctor(id) {
  const request = db.requests.find(r => r.id === id);
  request.doctorId = null;
  return replan(request.date, `${request.name} accepted another doctor`);
}

function cancelRequest(id) {
  const request = db.requests.find(r => r.id === id);
  db.requests = db.requests.filter(r => r.id !== id);
  delete planOn(request.date)[id];
  return replan(request.date, `${request.name} cancelled`);
}

// Staff have seen the options and picked one.
function addAbsence(absence, option, reason) {
  db.absences.push({ ...absence, id: newId() });
  const doctor = DOCTORS.find(d => d.id === absence.doctorId);
  savePlan(absence.date, `${doctor.name} is away ${clock(absence.from)} to ${clock(absence.to)}`, option, reason);
}

function removeAbsence(id) {
  const absence = db.absences.find(a => a.id === id);
  db.absences = db.absences.filter(a => a.id !== id);
  const doctor = DOCTORS.find(d => d.id === absence.doctorId);
  return replan(absence.date, `${doctor.name} is available again`);
}

function clearDay(date) {
  db.requests = db.requests.filter(r => r.date !== date);
  db.absences = db.absences.filter(a => a.date !== date);
  db.log = db.log.filter(l => l.date !== date);
  delete db.plans[date];
  saveDb();
}
