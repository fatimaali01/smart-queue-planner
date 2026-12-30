// Handles clicks and forms, then draws the right screen again.

const MENU = {
  staff: [["schedule", "Schedule"], ["patients", "Patients"], ["doctors", "Doctors"], ["compare", "Compare"], ["about", "How it works"]],
  patient: [["my", "Appointments"], ["about", "How it works"]]
};
const SCREENS = {
  schedule: () => scheduleScreen(day), patients: () => patientsScreen(day), doctors: () => doctorsScreen(day),
  compare: () => compareScreen(day), about: aboutScreen, my: myScreen
};

const get = id => document.getElementById(id);
let day = null;          // the day staff are looking at
let screen = null;
let undoCopy = null;     // the database before the last change
let pendingAbsence = null;

// ---------- SHOWING SCREENS ----------
function show(name) {
  const user = currentUser();
  const menu = MENU[user.role];
  screen = menu.some(([id]) => id === name) ? name : menu[0][0];
  get("menu").innerHTML = menu.map(([id, label]) =>
    `<button onclick="show('${id}')" ${id === screen ? 'aria-current="page"' : ""}>${label}</button>`).join("");
  get("userName").textContent = user.name;
  get("screen").innerHTML = SCREENS[screen]();
  window.scrollTo(0, 0);
}

function start() {
  const user = currentUser();
  get("loginPage").hidden = Boolean(user);
  get("app").hidden = !user;
  if (user) show(MENU[user.role][0][0]);
}

function toast(title, details, canUndo) {
  get("toastText").innerHTML = `<b>${safe(title)}</b> ${safe(details)}`;
  get("undoButton").hidden = !canUndo;
  get("toast").hidden = false;
}

function closeToast() {
  get("toast").hidden = true;
}

function rememberForUndo() {
  undoCopy = JSON.stringify(db);
}

function undo() {
  db = JSON.parse(undoCopy);
  saveDb();
  closeToast();
  show(screen);
}

function setDay(value) {
  if (value) day = value;
  show(screen);
}

function changeDay(step) {
  const d = new Date(day + "T12:00");
  d.setDate(d.getDate() + step);
  setDay(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
}

function changesText(decision, ownName) {
  const others = decision.changes.filter(c => !c.startsWith(ownName + " "));
  return others.length ? others.join(". ") + "." : "Nobody else changed.";
}

// ---------- LOGIN ----------
let registering = false;

function switchForm() {
  registering = !registering;
  get("nameField").hidden = !registering;
  get("loginTitle").textContent = registering ? "Create patient account" : "Log in";
  get("loginButton").textContent = registering ? "Create account" : "Log in";
  get("switchButton").textContent = registering ? "I already have an account" : "Create a patient account";
  get("loginPassword").autocomplete = registering ? "new-password" : "current-password";
  get("loginError").textContent = "";
}

async function submitLogin(event) {
  event.preventDefault();
  const form = event.target;
  const email = form.email.value.trim().toLowerCase();
  const password = form.password.value;
  let user;
  if (registering) {
    const name = form.fullName.value.trim();
    const error = checkNewUser(name, email, password);
    if (error) return void (get("loginError").textContent = error);
    user = await addUser(name, email, password, "patient");
    saveDb();
    switchForm();
  } else {
    user = await findLogin(email, password);
    if (!user) return void (get("loginError").textContent = "Email or password is wrong.");
  }
  get("loginError").textContent = "";
  form.reset();
  sessionStorage.setItem("userId", user.id);
  start();
}

function logOut() {
  sessionStorage.removeItem("userId");
  undoCopy = null;
  get("screen").innerHTML = "";
  closeToast();
  start();
}

// ---------- BOOKING AND CANCELLING ----------
function submitRequest(event) {
  event.preventDefault();
  const form = event.target;
  const user = currentUser();
  const isStaff = user.role === "staff";
  const error = message => { form.querySelector(".error").textContent = message; };

  let priority, reason;
  if (isStaff) {
    priority = Number(form.priority.value);
    reason = "Set by staff";
  } else {
    const age = Number(form.age.value);
    if (form.age.value === "" || age < 0 || age > 120) return error("Enter the patient's age.");
    ({ priority, reason } = priorityFor(age));
  }
  const request = {
    userId: isStaff ? null : user.id,
    date: isStaff ? day : form.date.value,
    name: form.name.value.trim(),
    serviceId: Number(form.service.value),
    priority, reason,
    from: Number(form.from.value),
    to: Number(form.to.value),
    doctorId: Number(form.doctor.value) || null
  };
  const problem = checkRequest(request);
  if (problem) return error(problem);

  rememberForUndo();
  const { id, decision } = addRequest(request);
  const slot = planOn(request.date)[id];
  show(screen);
  const title = slot ? `${request.name} is booked at ${slotText(slot)}.` : `No slot fits ${request.name} yet, so they are on the waiting list.`;
  toast(title, isStaff ? changesText(decision, request.name) : "", isStaff);
}

function cancelFromStaff(id) {
  const name = db.requests.find(r => r.id === id).name;
  rememberForUndo();
  const decision = cancelRequest(id);
  show(screen);
  toast(`${name} is cancelled.`, changesText(decision, name), true);
}

function cancelFromPatient(id) {
  if (!confirm("Cancel this appointment? Your slot will be offered to someone else.")) return;
  cancelRequest(id);
  show(screen);
  toast("Your appointment is cancelled.", "", false);
}

function sampleDay() {
  rememberForUndo();
  const decision = loadSampleDay(day, 20, Math.floor(Math.random() * 1000) + 1);
  show(screen);
  toast("Sample day loaded.", decision.reason, true);
}

function askClearDay() {
  if (!confirm(`Remove every request on ${niceDate(day)}?`)) return;
  rememberForUndo();
  clearDay(day);
  show(screen);
  toast("Day cleared.", "", true);
}

// ---------- DOCTOR ABSENCE ----------
function previewAbsence(event) {
  event.preventDefault();
  const form = event.target;
  const absence = { date: day, doctorId: Number(form.doctor.value), from: Number(form.from.value), to: Number(form.to.value) };
  const wrong = absence.to <= absence.from;
  form.querySelector(".error").textContent = wrong ? "The end time must be after the start time." : "";
  get("preview").innerHTML = "";
  if (wrong) return;
  pendingAbsence = absence;
  get("preview").innerHTML = previewHtml(decide(buildProblem(day, absence)));
}

function approveAbsence() {
  rememberForUndo();
  const decision = addAbsence(pendingAbsence);
  show("schedule");
  toast("New plan saved.", decision.reason, true);
}

function bringBack(id) {
  rememberForUndo();
  const decision = removeAbsence(id);
  show(screen);
  toast("Absence removed.", decision.reason, true);
}

// ---------- CALENDAR ----------
function download(fileName, text) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "text/calendar" }));
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(link.href);
}

function toEvent(r) {
  const slot = planOn(r.date)[r.id];
  const doctor = DOCTORS.find(d => d.id === slot.doctorId).name;
  return { id: r.id, date: r.date, start: slot.start, minutes: r.minutes, title: `${serviceName(r.serviceId)}, ${r.name}`, place: `Clinic, ${doctor}` };
}

function exportOne(id) {
  download("appointment.ics", makeCalendar([toEvent(db.requests.find(r => r.id === id))]));
}

function exportDay() {
  download(`clinic-${day}.ics`, makeCalendar(requestsOn(day).filter(r => planOn(day)[r.id]).map(toEvent)));
}

// ---------- EXPERIMENT ----------
function runExperiment() {
  get("experiment").innerHTML = "<p>Running. This takes a few seconds.</p>";
  // Wait a moment so the browser can draw the message first.
  setTimeout(() => {
    const rows = [
      { label: "New day, 20 patients", ...compareNewDays(20, 20) },
      { label: "New day, 28 patients", ...compareNewDays(28, 20) },
      { label: "3 cancellations", ...compareChanges("cancel", 20, 20) },
      { label: "Doctor absent", ...compareChanges("absent", 20, 20) }
    ];
    const search = compareSearch(20);
    get("experiment").innerHTML = compareTable(rows) + `<h3>Search effort</h3><div class="scroll"><table>
      <thead><tr><th>Search</th><th>Average nodes</th><th>Finished within limit</th></tr></thead><tbody>
      ${search.map(s => `<tr><td>${s.name}</td><td>${s.nodes.toFixed(1)}</td><td>${s.solved} of ${s.days}</td></tr>`).join("")}</tbody></table></div>`;
  }, 50);
}

// ---------- START ----------
loadDb().then(() => {
  day = dayText(1);
  start();
}).catch(error => {
  get("loginError").textContent = "The app could not start: " + error.message;
});
