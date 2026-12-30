// Experiments that compare our agent with the baselines.
// Used by the Compare screen and by tests/run-evaluation.js.

function sampleProblem(count, seed) {
  return { doctors: DOCTORS, requests: sampleRequests(count, seed), rooms: ROOMS, current: {} };
}

function average(list, key) {
  return list.reduce((sum, item) => sum + item[key], 0) / list.length;
}

function summarise(list) {
  const result = {};
  for (const key of ["missed", "urgentMissed", "wait", "changed", "cost"]) result[key] = average(list, key);
  return result;
}

// Experiment 1: plan an empty day.
function compareNewDays(patients, days) {
  const fcfs = [], agent = [];
  for (let seed = 1; seed <= days; seed++) {
    const problem = sampleProblem(patients, seed);
    fcfs.push(measure(firstComeFirstServed(problem), problem));
    agent.push(measure(decide(problem).plan, problem));
  }
  return { patients, days, fcfs: summarise(fcfs), agent: summarise(agent) };
}

// Experiment 2: change a planned day. Both methods start from the same plan.
// event is "urgent" (one urgent patient books), "cancel" (3 patients cancel)
// or "absent" (Dr. Raza leaves until 13:00).
function compareChanges(event, patients, days) {
  const fcfs = [], agent = [];
  for (let seed = 1; seed <= days; seed++) {
    const before = sampleProblem(patients, seed);
    const problem = { ...before, current: decide(before).plan };
    if (event === "urgent") {
      const extra = sampleRequests(60, seed + 500).find(r => r.priority === URGENT);
      problem.requests = [...before.requests, { ...extra, id: 999, arrival: 999 }];
    } else if (event === "cancel") {
      const booked = before.requests.filter(r => problem.current[r.id]);
      const cancelled = [2, 5, 8].map(i => booked[i].id);
      problem.requests = before.requests.filter(r => !cancelled.includes(r.id));
    } else {
      problem.doctors = DOCTORS.map(d => d.id === 2
        ? { ...d, blocked: [...d.blocked, { from: 540, to: 780 }] } : d);
    }
    fcfs.push(measure(firstComeFirstServed(problem), problem));
    agent.push(measure(decide(problem, event === "absent").plan, problem));
  }
  return { event, patients, days, fcfs: summarise(fcfs), agent: summarise(agent) };
}

// Experiment 3: how much work does each search do?
function compareSearch(days) {
  const LIMIT = 5000;
  const methods = {
    "Plain backtracking": { useMRV: false, useForwardChecking: false, limit: LIMIT },
    "Backtracking + MRV": { useMRV: true, useForwardChecking: false, limit: LIMIT },
    "Backtracking + MRV + forward checking": { useMRV: true, useForwardChecking: true, limit: LIMIT }
  };
  const rows = Object.keys(methods).map(name => ({ name, nodes: 0, solved: 0, days }));
  for (let seed = 1; seed <= days; seed++) {
    const problem = sampleProblem(20, seed);
    // Use only patients who are known to fit, so a solution always exists.
    const plan = planWholeDay(problem, { nodes: 0 });
    const patients = problem.requests.filter(r => plan[r.id]);
    const domains = {};
    for (const r of patients) domains[r.id] = getDomain(r, problem);
    for (const row of rows) {
      const stats = { nodes: 0 };
      if (backtrack(patients, {}, domains, problem, methods[row.name], stats)) row.solved++;
      row.nodes += stats.nodes / days;
    }
  }
  // Repair 3 patients: A* against the same search without a heuristic (UCS).
  for (const [name, useHeuristic] of [["Uniform-cost search", false], ["A*", true]]) {
    const row = { name, nodes: 0, solved: 0, days };
    for (let seed = 1; seed <= days; seed++) {
      const problem = sampleProblem(15, seed);
      const plan = planWholeDay(problem, { nodes: 0 });
      problem.requests.slice(0, 3).forEach(r => delete plan[r.id]);
      problem.requests = problem.requests.filter((r, i) => i < 3 || plan[r.id]);
      problem.current = plan;
      const stats = { nodes: 0 };
      repairPlan(problem, stats, useHeuristic, 1000);
      if (!stats.limitReached) row.solved++;
      row.nodes += stats.nodes / days;
    }
    rows.push(row);
  }
  return rows;
}
