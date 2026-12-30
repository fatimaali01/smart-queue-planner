// INFORMED SEARCH (A*): repair the plan after a small change.
//
// Everyone whose slot is still valid keeps it. A* only finds slots for the
// patients who have none (new, waiting, or their doctor became absent).
// If an urgent or high patient still has no slot, makeRoom() may move a few
// less urgent patients.
//
// State:  the choices made for the first k patients
// Action: give the next patient a free slot, or leave them waiting
// g:      cost of the choices so far
// h:      for each patient left, the cheapest slot still open to them
//
// h ignores that two waiting patients may want the same slot, so the real cost
// is never lower than h. That makes h admissible, and the first finished state
// taken from the queue is the cheapest one.

const BATCH = 4;     // patients solved together, because states grow very fast
const MAX_MOVES = 2; // fairness: patients that one change may move to make room

function repairPlan(problem, stats, useHeuristic = true, limit = 200) {
  let plan = keepValidSlots(problem);
  const toPlace = problem.requests
    .filter(r => !plan[r.id])
    .sort((a, b) => a.priority - b.priority || a.arrival - b.arrival);

  for (let i = 0; i < toPlace.length; i += BATCH) {
    plan = aStar(toPlace.slice(i, i + BATCH), plan, problem, stats, useHeuristic, limit);
  }

  let movesLeft = MAX_MOVES;
  for (const patient of toPlace) {
    if (plan[patient.id] || movesLeft === 0) continue;
    const result = makeRoom(patient, plan, problem, stats, movesLeft);
    if (result) {
      movesLeft -= result.moved;
      plan = result.plan;
    }
  }
  return plan;
}

// Tries to fit one patient by moving 1 other patient, then 2.
// Only less urgent patients can move, and they must all get another slot
// inside their own time window. Nobody loses their appointment.
function makeRoom(patient, plan, problem, stats, movesLeft) {
  const others = problem.requests.filter(r => plan[r.id] && r.priority > patient.priority
    && overlaps(plan[r.id].start, plan[r.id].start + r.minutes, patient.from, patient.to));

  const groups = [others.map(r => [r]), []];
  others.forEach((a, i) => others.slice(i + 1).forEach(b => groups[1].push([a, b])));

  for (let moved = 1; moved <= movesLeft; moved++) {
    let best = null;
    for (const group of groups[moved - 1]) {
      const rest = { ...plan };
      group.forEach(r => delete rest[r.id]);
      const everyone = [patient, ...group];
      const candidate = aStar(everyone, rest, problem, stats, true, 50);
      if (!everyone.every(r => candidate[r.id])) continue;
      if (!best || planCost(candidate, problem) < planCost(best, problem)) best = candidate;
    }
    if (best) return { plan: best, moved };
  }
  return null;
}

function aStar(patients, startPlan, problem, stats, useHeuristic, limit) {
  const cost = (r, slot) => requestCost(r, slot, problem.current);

  // Slots each patient could take next to the kept appointments, cheapest first
  const options = {};
  for (const r of patients) {
    options[r.id] = getDomain(r, problem)
      .filter(s => fits(r, s, startPlan, problem))
      .sort((a, b) => cost(r, a) - cost(r, b));
  }

  function heuristic(done, plan) {
    if (!useHeuristic) return 0; // without h, A* becomes uniform-cost search
    let total = 0;
    for (const r of patients.slice(done)) {
      total += cost(r, options[r.id].find(s => fits(r, s, plan, problem)));
    }
    return total;
  }

  const queue = [{ done: 0, plan: startPlan, g: 0, f: heuristic(0, startPlan) }];
  let expanded = 0;
  let deepest = queue[0];

  while (queue.length > 0) {
    // Take the state with the lowest f. If equal, the one with more patients done.
    let best = 0;
    for (let i = 1; i < queue.length; i++) {
      if (queue[i].f < queue[best].f ||
          (queue[i].f === queue[best].f && queue[i].done > queue[best].done)) best = i;
    }
    const state = queue[best];
    queue[best] = queue[queue.length - 1]; // fast way to remove one item
    queue.pop();

    if (state.done === patients.length) return state.plan; // goal
    if (state.done > deepest.done) deepest = state;
    if (expanded >= limit) break;
    expanded++;
    stats.nodes++;

    const patient = patients[state.done];
    const choices = options[patient.id].filter(s => fits(patient, s, state.plan, problem));
    choices.push(null); // waiting list
    for (const slot of choices) {
      const plan = slot ? { ...state.plan, [patient.id]: slot } : state.plan;
      const g = state.g + cost(patient, slot);
      queue.push({ done: state.done + 1, plan, g, f: g + heuristic(state.done + 1, plan) });
    }
  }

  // Limit reached: finish the deepest state with the cheapest free slots.
  stats.limitReached = true;
  const plan = { ...deepest.plan };
  for (const r of patients.slice(deepest.done)) {
    const slot = options[r.id].find(s => fits(r, s, plan, problem));
    if (slot) plan[r.id] = slot;
  }
  return plan;
}
