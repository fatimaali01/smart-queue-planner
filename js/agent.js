// THE AGENT (utility-based)
//
// Performance: few missed patients, short waits, few changed appointments
// Environment: one clinic day with doctors, rooms and patients
// Actuators:   book, move or drop an appointment
// Sensors:     new bookings, cancellations, doctor absences
//
// For a booking or a cancellation it only repairs the plan, so confirmed
// patients are respected. For bigger events (an absent doctor, a new day, or
// when staff ask for it) it also plans the whole day, compares the cost of the
// two plans and recommends one.

function decide(problem, canReplanDay = true) {
  const repairStats = { nodes: 0 };
  const wholeStats = { nodes: 0 };
  const repaired = repairPlan(problem, repairStats);
  const makeOption = (name, plan, stats) =>
    ({ name, plan, nodes: stats.nodes, numbers: measure(plan, problem), changes: listChanges(plan, problem) });

  const options = [makeOption("Repair with A*", repaired, repairStats)];
  if (!canReplanDay) {
    return { ...options[0], chosen: options[0].name, options, reason: explainRepair(options[0]) };
  }
  options.push(makeOption("Plan whole day with CSP", planWholeDay(problem, wholeStats), wholeStats));

  // If the cost is equal, keep the repair because it changes less.
  const chosen = options[1].numbers.cost < options[0].numbers.cost ? options[1] : options[0];
  const other = chosen === options[0] ? options[1] : options[0];

  return {
    plan: chosen.plan,
    chosen: chosen.name,
    options,
    reason: explain(chosen, other),
    changes: chosen.changes
  };
}

function explainRepair(option) {
  const moved = option.changes.filter(c => c.old && c.now).length;
  if (moved === 0) return "Repaired with A*. No confirmed appointment was changed.";
  return `Repaired with A*. ${moved} less urgent patient${moved > 1 ? "s" : ""} moved to make room, inside their own free time.`;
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
  return `${chosen.name} was chosen: ${reasons.join(", ")} (cost ${a.cost} against ${b.cost}).`;
}

// For a waiting patient who asked for one doctor: the first free slot with
// another doctor, or null. The agent does not take it without asking.
function otherDoctorSlot(request, plan, problem) {
  if (!request.doctorId || plan[request.id]) return null;
  const anyDoctor = { ...request, doctorId: null };
  return getDomain(anyDoctor, problem).find(s => fits(anyDoctor, s, plan, problem)) || null;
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
    if (sameSlot(old, now) || (!old && !now)) continue; // nothing new for this patient
    changes.push({ id: r.id, name: r.name, old: old || null, now: now || null });
  }
  return changes;
}

function changeText(c) {
  if (c.old && c.now) return `${c.name} moved from ${slotText(c.old)} to ${slotText(c.now)}`;
  if (c.now) return `${c.name} booked at ${slotText(c.now)}`;
  return `${c.name} lost ${slotText(c.old)} and is on the waiting list`;
}
