// Runs all experiments and writes docs/RESULTS.md
// Run with: node tests/run-evaluation.js
const fs = require("fs");
const path = require("path");
const app = require("./load.js");

const DAYS = 40;
const f = n => n.toFixed(1);
const lines = ["# Evaluation results", "",
  `Made by \`node tests/run-evaluation.js\`. Every row is the average of ${DAYS} synthetic days (seeds 1 to ${DAYS}).`,
  "Lower is better everywhere. FCFS means first come, first served.", ""];

function table(rows, firstTitle, firstText) {
  lines.push(`| ${firstTitle} | Method | Missed | Urgent missed | Average wait (min) | Appointments changed | Cost |`,
    "|---|---|---|---|---|---|---|");
  for (const row of rows) {
    for (const [name, n] of [["FCFS", row.fcfs], ["Our agent", row.agent]]) {
      lines.push(`| ${firstText(row)} | ${name} | ${f(n.missed)} | ${f(n.urgentMissed)} | ${f(n.wait)} | ${f(n.changed)} | ${Math.round(n.cost)} |`);
    }
  }
  lines.push("");
}

lines.push("## 1. Patients book one by one (how the app works)", "");
table([12, 20, 28].map(n => app.compareBookings(n, DAYS)), "Patients", r => r.patients);

lines.push("## 2. Planning a whole day at once", "", "All patients are known before planning starts. The app only plans a whole day when a doctor is absent.", "");
table([12, 20, 28].map(n => app.compareNewDays(n, DAYS)), "Patients", r => r.patients);

lines.push("## 3. Changing a planned day (20 patients)", "", "Both methods start from the same plan.", "");
const EVENTS = { urgent: "1 urgent booking", cancel: "3 cancellations", absent: "Doctor absent 9:00 to 13:00" };
table([app.compareChanges("urgent", 20, DAYS), app.compareChanges("cancel", 20, DAYS), app.compareChanges("absent", 20, DAYS)], "Event",
  r => EVENTS[r.event]);

lines.push("## 4. Search effort", "",
  "Backtracking rows: find slots for about 20 patients, limit 5000. Last two rows: place 3 patients, limit 1000.", "",
  "| Search | Average nodes | Finished within limit |", "|---|---|---|");
for (const row of app.compareSearch(DAYS)) lines.push(`| ${row.name} | ${f(row.nodes)} | ${row.solved} of ${row.days} |`);

fs.writeFileSync(path.join(__dirname, "../docs/RESULTS.md"), lines.join("\n") + "\n");
console.log(lines.join("\n"));

// Also save one small example day as sample input and output.
const sample = app.sampleProblem(8, 3);
const decision = app.decide(sample);
const samples = path.join(__dirname, "../samples");
fs.mkdirSync(samples, { recursive: true });
fs.writeFileSync(path.join(samples, "input.json"), JSON.stringify(sample, null, 2) + "\n");
fs.writeFileSync(path.join(samples, "output.json"), JSON.stringify(decision, null, 2) + "\n");
