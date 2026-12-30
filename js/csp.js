// CONSTRAINT SATISFACTION (CSP): plan the whole day again.
//
// Variables:   the patients
// Domains:     the slots each patient could use (getDomain)
// Constraints: one patient per doctor at a time, limited rooms (fits)
// Search:      backtracking + MRV heuristic + forward checking

// options: useMRV, useForwardChecking, limit. stats.nodes counts the slots tried.
function backtrack(patients, plan, domains, problem, options, stats) {
  const waiting = patients.filter(p => !plan[p.id]);
  if (waiting.length === 0) return plan;

  // MRV: choose the patient with the fewest slots left
  let patient = waiting[0];
  if (options.useMRV) {
    for (const p of waiting) {
      if (domains[p.id].length < domains[patient.id].length) patient = p;
    }
  }

  for (const slot of domains[patient.id]) {
    if (stats.nodes >= options.limit) return null; // give up, search is too long
    stats.nodes++;
    if (!fits(patient, slot, plan, problem)) continue;

    const newPlan = { ...plan, [patient.id]: slot };
    let newDomains = domains;
    if (options.useForwardChecking) {
      newDomains = forwardCheck(waiting, patient, newPlan, domains, problem);
      if (!newDomains) continue; // somebody has no slot left, try the next one
    }
    const result = backtrack(patients, newPlan, newDomains, problem, options, stats);
    if (result) return result;
  }
  return null; // dead end, go back
}

// Forward checking: remove slots that no longer fit.
// Returns null as soon as one waiting patient has nothing left.
function forwardCheck(waiting, justPlaced, plan, domains, problem) {
  const newDomains = {};
  for (const p of waiting) {
    if (p.id === justPlaced.id) continue;
    newDomains[p.id] = domains[p.id].filter(s => fits(p, s, plan, problem));
    if (newDomains[p.id].length === 0) return null;
  }
  return newDomains;
}

const CSP_OPTIONS = { useMRV: true, useForwardChecking: true, limit: 300 };

// Adds patients one by one, urgent first. For each new patient, solve the CSP
// for everyone accepted so far plus the new one. If there is no solution the
// new patient waits, so a routine patient can never push out an urgent one.
function planWholeDay(problem, stats) {
  const hasSlot = r => problem.current[r.id] ? 0 : 1;
  const order = [...problem.requests].sort((a, b) =>
    a.priority - b.priority || hasSlot(a) - hasSlot(b) || a.arrival - b.arrival);

  let accepted = [];
  let plan = {};
  for (const request of order) {
    const group = [...accepted, request];
    const domains = {};
    for (const r of group) {
      // Try the slot from the plan so far first, then the cheapest slot.
      const score = s => sameSlot(s, plan[r.id]) ? -1 : requestCost(r, s, problem.current);
      domains[r.id] = getDomain(r, problem).sort((a, b) => score(a) - score(b));
    }
    if (domains[request.id].length === 0) continue;

    const search = { nodes: 0 };
    const result = backtrack(group, {}, domains, problem, CSP_OPTIONS, search);
    stats.nodes += search.nodes;
    if (result) {
      accepted = group;
      plan = result;
    }
  }
  return plan;
}
