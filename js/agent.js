// THE AGENT (utility-based)
//
// Performance: few missed patients, short waits, few changed appointments
// Environment: one clinic day with doctors, rooms and patients
// Actuators:   book, move or drop an appointment
// Sensors:     new bookings, cancellations, doctor absences
//
// After every change it makes two plans, compares their cost and picks one.

function decide(problem) {
  const repairStats = { nodes: 0 };
  const wholeStats = { nodes: 0 };
  const repaired = repairPlan(problem, repairStats);
  const whole = planWholeDay(problem, wholeStats);

  const options = [
    { name: "Repair with A*", plan: repaired, nodes: repairStats.nodes, numbers: measure(repaired, problem) },
    { name: "Plan whole day with CSP", plan: whole, nodes: wholeStats.nodes, numbers: measure(whole, problem) }
  ];
  // If the cost is equal, keep the repair because it changes less.
  const chosen = options[1].numbers.cost < options[0].numbers.cost ? options[1] : options[0];
  const other = chosen === options[0] ? options[1] : options[0];

  return {
    plan: chosen.plan,
    chosen: chosen.name,
    options,
    reason: explain(chosen, other),
    changes: listChanges(chosen.plan, problem)
  };
}

function explain(chosen, other) {
  const a = chosen.numbers, b = other.numbers;
  if (a.cost === b.cost) return `Both plans cost ${a.cost}, so the agent kept the repair.`;
  const reasons = [];
  if (a.urgentMissed < b.urgentMissed) reasons.push("fewer urgent patients are missed");
  if (a.missed < b.missed) reasons.push("more patients get a slot");
  if (a.changed < b.changed) reasons.push("fewer confirmed appointments change");
  if (Math.round(a.wait) < Math.round(b.wait)) reasons.push("the average wait is shorter");
  if (reasons.length === 0) reasons.push("it balances waiting and changes better");
  return `${chosen.name} was chosen: ${reasons.join(" and ")} (cost ${a.cost} against ${b.cost}).`;
}

function clock(minutes) {
  return Math.floor(minutes / 60) + ":" + String(minutes % 60).padStart(2, "0");
}

function slotText(slot) {
  return `${clock(slot.start)} with ${DOCTORS.find(d => d.id === slot.doctorId).name}`;
}

// What is different from the plan before
function listChanges(plan, problem) {
  const changes = [];
  for (const r of problem.requests) {
    const old = problem.current[r.id], now = plan[r.id];
    if (sameSlot(old, now)) continue;
    if (old && now) changes.push(`${r.name} moved from ${slotText(old)} to ${slotText(now)}`);
    else if (now) changes.push(`${r.name} booked at ${slotText(now)}`);
    else if (old) changes.push(`${r.name} lost ${slotText(old)} and is on the waiting list`);
  }
  return changes;
}
