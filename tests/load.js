// The browser loads the js files with <script> tags. For Node we join the same
// files and hand back the functions the tests need.
const fs = require("fs");
const path = require("path");

const files = ["data", "constraints", "cost", "fcfs", "csp", "astar", "agent", "evaluation", "calendar"];
const code = files.map(f => fs.readFileSync(path.join(__dirname, "../js", f + ".js"), "utf8")).join("\n");
const names = ["DOCTORS", "ROOMS", "sampleRequests", "getDomain", "fits", "findViolations", "requestCost",
  "planCost", "measure", "firstComeFirstServed", "backtrack", "planWholeDay", "repairPlan", "decide",
  "sampleProblem", "compareNewDays", "compareChanges", "compareSearch", "makeCalendar", "MAX_MOVES", "otherDoctorSlot"];
module.exports = new Function(`${code}\nreturn { ${names.join(", ")} };`)();
