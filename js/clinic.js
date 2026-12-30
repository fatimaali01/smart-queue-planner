// Connects the database to the agent. Every change to a day goes through
// replan(), so the plan on screen is always the agent's latest decision.

function requestsOn(date) {
  return db.requests.filter(r => r.date === date);
}

function planOn(date) {
  return db.plans[date] || {};
}

// What the agent can "see" for one day
function buildProblem(date, extraAbsence) {
  const absences = db.absences.filter(a => a.date === date);
  if (extraAbsence) absences.push(extraAbsence);
  const doctors = DOCTORS.map(d => ({
    ...d,
    blocked: [...d.blocked, ...absences.filter(a => a.doctorId === d.id)]
  }));
  return { doctors, requests: requestsOn(date), rooms: ROOMS, current: planOn(date) };
}

function replan(date, title) {
  const decision = decide(buildProblem(date));
  const old = planOn(date);
  for (const r of requestsOn(date)) {
    // Remember the old time so the patient can see that it changed.
    if (old[r.id] && !sameSlot(old[r.id], decision.plan[r.id])) r.changedFrom = slotText(old[r.id]);
  }
  db.plans[date] = decision.plan;
  db.log.unshift({
    date, title, reason: decision.reason, changes: decision.changes,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  });
  db.log = db.log.slice(0, 100);
  saveDb();
  return decision;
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
  const possible = getDomain({ ...request, minutes: service.minutes }, { doctors: DOCTORS });
  if (possible.length === 0) return "No doctor works at that time for this service. Choose a longer time range.";
  return "";
}

function addRequest(request) {
  const service = SERVICES.find(s => s.id === request.serviceId);
  const id = newId();
  db.requests.push({ ...request, id, arrival: id, minutes: service.minutes });
  return { id, decision: replan(request.date, `${request.name} asked for an appointment`) };
}

function cancelRequest(id) {
  const request = db.requests.find(r => r.id === id);
  db.requests = db.requests.filter(r => r.id !== id);
  delete planOn(request.date)[id];
  return replan(request.date, `${request.name} cancelled`);
}

function addAbsence(absence) {
  db.absences.push({ ...absence, id: newId() });
  const doctor = DOCTORS.find(d => d.id === absence.doctorId);
  return replan(absence.date, `${doctor.name} is away ${clock(absence.from)} to ${clock(absence.to)}`);
}

function removeAbsence(id) {
  const absence = db.absences.find(a => a.id === id);
  db.absences = db.absences.filter(a => a.id !== id);
  const doctor = DOCTORS.find(d => d.id === absence.doctorId);
  return replan(absence.date, `${doctor.name} is available again`);
}

function loadSampleDay(date, count, seed) {
  for (const r of sampleRequests(count, seed)) {
    const id = newId();
    db.requests.push({ ...r, id, arrival: id, date, userId: null, reason: "Sample patient" });
  }
  return replan(date, `Sample day loaded with ${count} patients`);
}

function clearDay(date) {
  db.requests = db.requests.filter(r => r.date !== date);
  db.absences = db.absences.filter(a => a.date !== date);
  db.log = db.log.filter(l => l.date !== date);
  delete db.plans[date];
  saveDb();
}
