// Every function here returns the HTML of one screen or one part of it.

function safe(text) {
  return String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
}

function niceDate(date) {
  return new Date(date + "T12:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
}

function shortDate(date) {
  return new Date(date + "T12:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function pill(priority) {
  const name = PRIORITY_NAMES[priority];
  return `<span class="pill ${name.toLowerCase()}">${name}</span>`;
}

function serviceName(id) {
  return SERVICES.find(s => s.id === id).name;
}

function timeOptions(from, to, step, chosen) {
  let html = "";
  for (let t = from; t <= to; t += step) html += `<option value="${t}" ${t === chosen ? "selected" : ""}>${clock(t)}</option>`;
  return html;
}

const serviceOptions = () => SERVICES.map(s => `<option value="${s.id}">${s.name} (${s.minutes} min)</option>`).join("");
const doctorOptions = () => DOCTORS.map(d => `<option value="${d.id}">${d.name}</option>`).join("");

function dayBar(date, buttons = "") {
  return `<div class="daybar">
    <button type="button" onclick="changeDay(-1)" aria-label="Previous day">&lsaquo;</button>
    <input type="date" value="${date}" onchange="setDay(this.value)" aria-label="Day">
    <button type="button" onclick="changeDay(1)" aria-label="Next day">&rsaquo;</button>
    ${buttons}</div>`;
}

// ---------- STAFF: SCHEDULE ----------
function scheduleScreen(date) {
  const problem = buildProblem(date);
  const plan = planOn(date);
  const n = measure(plan, problem);
  const waiting = problem.requests.filter(r => !plan[r.id]);
  const log = db.log.filter(l => l.date === date);

  if (problem.requests.length === 0) {
    return `<div class="head"><div><h1>Schedule</h1><p>${niceDate(date)}</p></div>${dayBar(date)}</div>
      <section class="blank"><h2>No requests for this day</h2>
      <p>Add the first patient and the agent will find a slot.</p>
      <button class="main" onclick="show('patients')">Add a patient</button></section>`;
  }

  return `<div class="head"><div><h1>Schedule</h1><p>${niceDate(date)}</p></div>
      ${dayBar(date, `<button onclick="exportDay()">Export calendar</button>`)}</div>
    <div class="numbers">
      <div><b>${n.booked}</b> booked</div>
      <div class="${n.missed ? "warn" : ""}"><b>${n.missed}</b> on waiting list</div>
      <div><b>${Math.round(n.wait)}<small> min</small></b> average wait</div>
      <div><b>${roomCount()}</b> room${roomCount() > 1 ? "s" : ""} for ${DOCTORS.length} doctors</div>
    </div>
    <div class="columns day">
      ${waiting.length || noticesOn(date).length ? `<div class="todo">${waitingList(waiting, plan, problem)}${informList(date)}</div>` : ""}
      <section class="schedule">
        <div class="title"><h2>Appointments</h2><span>${pill(1)} ${pill(2)} ${pill(3)}</span></div>
        ${dayGrid(problem, plan)}${dayList(problem, plan)}
      </section>
      <section class="decisions"><h2>Agent decisions</h2><ol class="log">${log.slice(0, 5).map(logItem).join("")}</ol></section>
    </div>`;
}

function waitingList(waiting, plan, problem) {
  if (!waiting.length) return "";
  return `<section><h2>Waiting list (${waiting.length})</h2><ul class="people">${waiting.map(r => {
    const other = otherDoctorSlot(r, plan, problem);
    return `<li><span><b>${safe(r.name)}</b><small>${serviceName(r.serviceId)}, ${clock(r.from)} to ${clock(r.to)}</small>
      <small>${waitingReason(r, plan, problem)}</small>
      ${other ? `<button onclick="takeOtherDoctor(${r.id})">Book ${slotText(other)}</button>` : ""}</span>${pill(r.priority)}</li>`;
  }).join("")}</ul><p class="hint">The agent tries these patients again after every change. Ask the patient before booking another doctor.</p></section>`;
}

function waitingReason(request, plan, problem) {
  const wanted = DOCTORS.find(d => d.id === request.doctorId);
  const slots = getDomain(request, problem);
  if (slots.length === 0) return `${wanted ? wanted.name + " is" : "Doctors are"} not working at this time`;
  // Would there be a slot if rooms did not matter?
  const doctorIsFree = slots.some(s => fits(request, s, plan, { ...problem, rooms: Infinity }));
  if (doctorIsFree) return "A doctor is free, but all rooms are full";
  return wanted ? `Asked for ${wanted.name}, who is full` : "All suitable doctors are full";
}

function logItem(item) {
  return `<li><b>${safe(item.title)}</b> <small>${item.time}</small><p>${safe(item.reason)}</p>
    ${item.changes.length ? `<details><summary>${item.changes.length} change${item.changes.length > 1 ? "s" : ""}</summary>
      <ul>${item.changes.map(c => `<li>${safe(c)}</li>`).join("")}</ul></details>` : ""}</li>`;
}

// Shown until the patient is informed
function movedTag(r) {
  if (!r.notice) return "";
  return r.notice.old ? " <i>Moved</i>" : " <i>New</i>";
}

const ROW = 22; // height of 15 minutes in pixels, .lane in style.css draws a line every 4 rows

function dayGrid(problem, plan) {
  const top = t => (t - DAY_START) / STEP * ROW;
  const height = top(DAY_END);
  let hours = "";
  for (let t = DAY_START; t < DAY_END; t += 60) hours += `<span style="top:${top(t)}px">${clock(t)}</span>`;

  const columns = problem.doctors.map(d => {
    const closed = [{ from: DAY_START, to: d.start, off: true }, { from: d.end, to: DAY_END, off: true }, ...d.blocked];
    let html = closed.filter(b => b.to > b.from).map(b =>
      `<div class="closed" style="top:${top(b.from)}px;height:${top(b.to) - top(b.from)}px">${b.off ? "" : b.doctorId ? "Away" : "Lunch"}</div>`).join("");
    for (const r of problem.requests) {
      const slot = plan[r.id];
      if (!slot || slot.doctorId !== d.id) continue;
      html += `<div class="visit ${PRIORITY_NAMES[r.priority].toLowerCase()} ${r.minutes > 15 ? "" : "short"}" style="top:${top(slot.start) + 1}px;height:${r.minutes / STEP * ROW - 2}px"
        title="${safe(r.name)}, ${serviceName(r.serviceId)}, ${clock(slot.start)} to ${clock(slot.start + r.minutes)}">
        <b>${safe(r.name)}</b>${movedTag(r)} <span>${clock(slot.start)}${r.minutes > 15 ? ", " + serviceName(r.serviceId) : ""}</span></div>`;
    }
    return `<div class="doctor"><h3>${d.name}</h3><div class="lane" style="height:${height}px">${html}</div></div>`;
  }).join("");
  return `<div class="grid"><div class="hours" style="height:${height}px">${hours}</div>${columns}</div>`;
}

// The same day as a list. Shown instead of the grid on phones.
function dayList(problem, plan) {
  const booked = problem.requests.filter(r => plan[r.id]).sort((a, b) => plan[a.id].start - plan[b.id].start);
  return `<ul class="people daylist">${booked.map(r => `<li><time>${clock(plan[r.id].start)}</time><span><b>${safe(r.name)}</b>
    <small>${serviceName(r.serviceId)}, ${DOCTORS.find(d => d.id === plan[r.id].doctorId).name}</small>${movedTag(r)}</span>${pill(r.priority)}</li>`).join("")}</ul>`;
}

// ---------- STAFF: PATIENTS ----------
function patientsScreen(date) {
  const plan = planOn(date);
  // Waiting patients first (as time 0), then by appointment time
  const time = r => plan[r.id] ? plan[r.id].start : 0;
  const list = [...requestsOn(date)].sort((a, b) => time(a) - time(b) || a.priority - b.priority);
  return `<div class="head"><div><h1>Patients</h1><p>${niceDate(date)}</p></div>${dayBar(date)}</div>
    <div class="columns form-first">
      <section><h2>Add a patient</h2>${requestForm(true)}</section>
      <section><div class="title"><h2>Requests (${list.length})</h2>
        ${list.length ? `<button onclick="askClearDay()">Clear day</button>` : ""}</div>
        ${list.length ? `<table class="cards"><thead><tr><th>Patient</th><th>Priority</th><th>Available</th><th>Appointment</th><th></th></tr></thead><tbody>
        ${list.map(r => `<tr><td><b>${safe(r.name)}</b><small>${serviceName(r.serviceId)}</small></td><td>${pill(r.priority)}</td>
          <td data-label="Available">${clock(r.from)} to ${clock(r.to)}</td>
          <td data-label="Appointment">${plan[r.id] ? slotText(plan[r.id]) : `<span class="missed">Waiting list</span>`}</td>
          <td><button class="quiet" onclick="cancelFromStaff(${r.id})" aria-label="Cancel ${safe(r.name)}">Cancel</button></td></tr>`).join("")}</tbody></table>`
          : `<p class="hint">No requests yet. Add the first patient with the form.</p>`}
      </section></div>`;
}

function requestForm(isStaff) {
  return `<form id="requestForm" class="${isStaff ? "staff" : ""}" onsubmit="submitRequest(event)" novalidate>
    <label class="full">Patient name<input name="name" maxlength="40" autocomplete="off" value="${isStaff ? "" : safe(currentUser().name)}"></label>
    ${isStaff
      ? `<label class="full">Priority<select name="priority"><option value="3">Routine</option><option value="2">High</option><option value="1">Urgent</option></select></label>`
      : `<label>Date<input type="date" name="date" min="${dayText(1)}" max="${dayText(30)}" value="${dayText(1)}"></label>
         <label>Age<input type="number" name="age" min="0" max="120" inputmode="numeric"></label>`}
    <label class="full">Service<select name="service">${serviceOptions()}</select></label>
    <label class="full">Doctor<select name="doctor"><option value="">Any doctor</option>${doctorOptions()}</select></label>
    <label>Available from<select name="from">${timeOptions(DAY_START, DAY_END - 15, 30, DAY_START)}</select></label>
    <label>Finished by<select name="to">${timeOptions(DAY_START + 30, DAY_END, 30, 720)}</select></label>
    <p class="error" role="alert"></p>
    <button class="main">${isStaff ? "Add patient" : "Request appointment"}</button></form>`;
}

// ---------- STAFF: DOCTORS ----------
function doctorsScreen(date) {
  const plan = planOn(date);
  const away = db.absences.filter(a => a.date === date);
  return `<div class="head"><div><h1>Doctors</h1><p>${niceDate(date)}</p></div>${dayBar(date)}</div>
    <div class="cards3">${clinicDoctors().map(d => {
      const booked = Object.values(plan).filter(s => s.doctorId === d.id).length;
      return `<section><h2>${d.name}</h2>
      <p>${clock(d.start)} to ${clock(d.end)}</p>
      <p>Lunch 13:00 to 14:00</p>
      <p class="hint">${d.services.map(serviceName).join(", ")}</p>
      <p><b>${booked}</b> appointment${booked === 1 ? "" : "s"}</p>
      ${away.filter(a => a.doctorId === d.id).map(a => `<p class="away">Away ${clock(a.from)} to ${clock(a.to)}
        <button onclick="bringBack(${a.id})">Remove</button></p>`).join("")}</section>`;
    }).join("")}</div>
    <section><h2>Record an absence</h2>
      <p class="hint">The agent shows its new plan first. Nothing changes until you approve it.</p>
      <form id="absenceForm" class="inline" onsubmit="previewAbsence(event)">
        <label>Doctor<select name="doctor">${doctorOptions()}</select></label>
        <label>Away from<select name="from">${timeOptions(DAY_START, DAY_END - 30, 30, DAY_START)}</select></label>
        <label>Until<select name="to">${timeOptions(DAY_START + 30, DAY_END, 30, 780)}</select></label>
        <button class="main">Preview new plan</button><p class="error" role="alert"></p></form>
      <div id="preview"></div></section>
    <section><h2>Hours and rooms</h2>
      <p class="hint">Used for every day. If you change them, the agent repairs the days that are already booked.</p>
      ${settingsForm()}</section>`;
}

function settingsForm() {
  const roomOptions = DOCTORS.map((d, i) => `<option value="${i + 1}" ${i + 1 === roomCount() ? "selected" : ""}>${i + 1}</option>`).join("");
  return `<form id="settingsForm" class="settings" onsubmit="submitSettings(event)">
    <label>Number of rooms<select name="rooms">${roomOptions}</select></label>
    ${clinicDoctors().map(d => `<fieldset><legend>${d.name}</legend>
      <label>Starts<select name="start${d.id}">${timeOptions(DAY_START, DAY_END - 60, 30, d.start)}</select></label>
      <label>Finishes<select name="end${d.id}">${timeOptions(DAY_START + 60, DAY_END, 30, d.end)}</select></label></fieldset>`).join("")}
    <p class="error" role="alert"></p><button class="main">Save hours and rooms</button></form>`;
}

function previewHtml(decision) {
  return `<h3>Choose a plan</h3><div class="options">${decision.options.map((o, i) => `
    <div class="${o.name === decision.chosen ? "chosen" : ""}"><b>${o.name}</b>${o.name === decision.chosen ? " <span class='tag'>Recommended</span>" : ""}
      <dl><dt>Missed</dt><dd>${o.numbers.missed}</dd><dt>Average wait</dt><dd>${Math.round(o.numbers.wait)} min</dd>
      <dt>Confirmed appointments changed</dt><dd>${o.numbers.changed}</dd><dt>Cost</dt><dd>${o.numbers.cost}</dd></dl>
      ${o.changes.length ? `<details><summary>See who changes</summary>${changeTable(o.changes)}</details>` : ""}
      <button class="${o.name === decision.chosen ? "main" : ""}" onclick="usePlan(${i})">Use this plan</button></div>`).join("")}</div>
    <p class="hint">${safe(decision.reason)}</p>
    <button onclick="show(screen)">Keep things as they are</button>`;
}

// ---------- WHAT CHANGED ----------
function changeTable(changes) {
  const time = slot => slot ? `<b>${clock(slot.start)}</b><small>${DOCTORS.find(d => d.id === slot.doctorId).name}</small>` : `<span>Waiting list</span>`;
  return `<table class="changes"><thead><tr><th>Patient</th><th>Before</th><th>Now</th></tr></thead><tbody>${changes.map(c =>
    `<tr><td>${safe(c.name)}</td><td>${time(c.old)}</td><td class="${c.now ? "" : "missed"}">${time(c.now)}</td></tr>`).join("")}</tbody></table>`;
}

// Stays at the top of the screen until staff press Done.
function changeCard(card) {
  return `<section class="card-change ${card.warn ? "warn" : ""}" role="status"><div class="title"><h2>${safe(card.title)}</h2>
      <span>${card.canUndo ? `<button onclick="undo()">Undo</button>` : ""} <button class="main" onclick="closeCard()">Done</button></span></div>
    <p>${safe(card.text)}</p>${card.changes.length ? changeTable(card.changes) : ""}</section>`;
}

function informList(date) {
  const list = noticesOn(date);
  if (!list.length) return "";
  return `<section class="inform"><h2>Patients to inform (${list.length})</h2>
    <p class="hint">Call these patients about their new time, then mark them. Patients with an account can also confirm it themselves.</p>
    <ul class="people">${list.map(r => `<li><span><b>${safe(r.name)}</b><small>${noticeText(r.notice)}</small></span>
      <button onclick="markInformed(${r.id})" aria-label="${safe(r.name)} is informed">Informed</button></li>`).join("")}</ul></section>`;
}

function noticeText(notice) {
  const time = slot => slot ? slotText(slot) : "waiting list";
  return `${time(notice.old)} &rarr; <b>${time(notice.now)}</b>`;
}

// ---------- STAFF: SETTINGS ----------
function settingsScreen() {
  const patients = db.users.filter(u => u.role === "patient").length;
  return `<div class="head"><div><h1>Settings</h1><p>Manage the data saved in this browser.</p></div></div>
    <section><h2>Saved data</h2><dl class="saved"><dt>Appointment requests</dt><dd>${db.requests.length}</dd>
      <dt>Doctor absences</dt><dd>${db.absences.length}</dd><dt>Patient accounts</dt><dd>${patients}</dd>
      <dt>Rooms</dt><dd>${roomCount()}</dd></dl></section>
    <section><h2>Reset all data</h2>
      <p>This removes all requests, absences, decisions and new patient accounts. Rooms and working hours go back to default. Only the two demo accounts stay.</p>
      <button class="danger" onclick="resetAll()">Reset all data</button></section>`;
}

// ---------- ABOUT ----------
function aboutScreen() {
  const table = (title, rows) => `<section><h2>${title}</h2><table class="about">${rows.map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join("")}</table></section>`;
  return `<div class="head"><div><h1>How it works</h1><p>The AI ideas behind the planner and where to find them in the code.</p></div></div>
    <div class="halves">${table("The agent (PEAS), agent.js", [
      ["Performance", "Few missed patients, short waits, few changed appointments"],
      ["Fairness", "One booking may move at most 2 patients, only less urgent ones, and nobody loses their slot"],
      ["Environment", "One clinic day with doctors, rooms and patients"],
      ["Actuators", "Book, move or drop an appointment"],
      ["Sensors", "New requests, cancellations and doctor absences"]])}
    ${table("The day as a CSP, csp.js", [
      ["Variables", "The patients"],
      ["Domains", "Every doctor and time each patient could take"],
      ["Constraints", "One patient per doctor at a time, and a limited number of rooms"],
      ["Search", "Backtracking with MRV and forward checking"]])}
    ${table("Repair with A*, astar.js", [
      ["State", "Choices made for the first few patients"],
      ["Action", "Give the next patient a slot, or leave them waiting"],
      ["g", "Cost of the choices so far"],
      ["h", "Cheapest slot still open to each patient left"]])}
    ${table("Cost of a plan, cost.js", [
      ["Waiting", "1 point a minute, 2 for high and 3 for urgent patients"],
      ["Missed", "800 routine, 2000 high, 5000 urgent"],
      ["Moved", "30 for changing a confirmed time"],
      ["Dropped", "300 extra for taking a confirmed slot away"]])}</div>`;
}

// ---------- PATIENT ----------
function myScreen() {
  const user = currentUser();
  const mine = db.requests.filter(r => r.userId === user.id && r.date >= dayText(0)).sort((a, b) => a.date.localeCompare(b.date));
  return `<div class="head"><div><h1>Hello, ${safe(user.name.split(" ")[0])}</h1><p>Tell us when you are free and we will find the best slot.</p></div></div>
    ${mine.some(r => r.notice) ? `<p class="changed"><b>One of your appointments has changed.</b> <a href="#mine">See it under My appointments</a></p>` : ""}
    <div class="columns my-page"><section><h2>Request an appointment</h2>${requestForm(false)}
      <p class="hint">In an emergency, call the clinic instead of booking here.</p></section>
    <section id="mine"><h2>My appointments</h2>${mine.length ? mine.map(ticket).join("")
      : `<p class="hint">You have no appointments yet. Send a request and it will show up here.</p>`}</section></div>`;
}

function ticket(r) {
  const slot = planOn(r.date)[r.id];
  const canChange = r.date > dayText(0);
  const other = canChange ? otherDoctorSlot(r, planOn(r.date), buildProblem(r.date)) : null;
  return `<article class="ticket ${slot ? "" : "waiting"}"><div class="when">${slot ? clock(slot.start) : "Waiting"}</div>
    <div><b>${serviceName(r.serviceId)}</b> for ${safe(r.name)}<br>${niceDate(r.date)}${slot ? ", " + DOCTORS.find(d => d.id === slot.doctorId).name : ""}
      <p class="hint">${slot ? "" : other ? "Your doctor is full, but another doctor is free. " : "No slot is free yet. We try again after every change. "}Priority: ${PRIORITY_NAMES[r.priority]} (${safe(r.reason)})</p>
      ${r.notice ? `<div class="changed"><b>${!r.notice.old ? "Good news, you have a slot" : r.notice.now ? "Your time has changed" : "Your slot is no longer available"}</b>
        <p>${noticeText(r.notice)}</p><p>${r.notice.now ? "It is still inside the hours you gave us. If it does not suit you, cancel below." : "You are on the waiting list and we keep trying."}</p>
        <button onclick="markInformed(${r.id})">OK, I have seen this</button></div>` : ""}
      ${slot ? `<button onclick="exportOne(${r.id})">Add to calendar</button>` : ""}
      ${other ? `<button class="main" onclick="takeOtherDoctor(${r.id})">Take ${slotText(other)}</button>` : ""}
      ${canChange ? `<button onclick="cancelFromPatient(${r.id})">Cancel</button>` : ""}</div></article>`;
}
