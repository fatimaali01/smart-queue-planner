// Experiments that compare our agent with the baselines.
// Used by run-evaluation.js and planner.test.js. Not part of the app.

const SAMPLE_NAMES = ["Ayesha", "Bilal", "Sana", "Usman", "Zainab", "Hassan", "Mariam", "Ali",
  "Iqra", "Hamza", "Noor", "Saad", "Laiba", "Danish", "Hira", "Omar", "Rabia", "Taha", "Anum",
  "Fahad", "Mehwish", "Junaid", "Kiran", "Waleed", "Sidra", "Imran", "Amna", "Rehan", "Nida", "Kashif"];

// Random numbers that repeat for the same seed, so results can be reproduced.
function makeRandom(seed) {
  let value = seed * 7919 + 17;
  return function () {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}

function pick(list, random) {
  return list[Math.floor(random() * list.length)];
}

// Makes a list of invented requests. No real patient data is used.
function sampleRequests(count, seed) {
  const random = makeRandom(seed);
  const requests = [];
  while (requests.length < count) {
    const i = requests.length;
    const service = pick([SERVICES[0], SERVICES[0], SERVICES[1], SERVICES[2], SERVICES[3]], random);
    const priority = pick([1, 1, 2, 2, 2, 3, 3, 3, 3, 3], random);
    // Urgent patients have short windows, routine patients are flexible.
    const length = pick({ 1: [60, 90, 120], 2: [90, 120, 180], 3: [180, 240, 420] }[priority], random);
    const starts = (DAY_END - DAY_START - length) / 30 + 1;
    const from = DAY_START + Math.floor(random() * starts) * 30;
    const able = DOCTORS.filter(d => d.services.includes(service.id));
    const request = {
      id: i + 1,
      name: SAMPLE_NAMES[i % SAMPLE_NAMES.length],
      serviceId: service.id,
      minutes: service.minutes,
      priority,
      from,
      to: from + length,
      doctorId: random() < 0.2 ? pick(able, random).id : null,
      arrival: i + 1
    };
    // Skip requests nobody could ever meet, for example only during lunch.
    if (getDomain(request, { doctors: DOCTORS }).length > 0) requests.push(request);
  }
  return requests;
}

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

// Experiment 1: patients book one by one, like in the app.
// "changed" counts every time a confirmed appointment moved during the day.
function compareBookings(patients, days) {
  const fcfs = [], agent = [];
  for (let seed = 1; seed <= days; seed++) {
    const all = sampleProblem(patients, seed);
    fcfs.push(measure(firstComeFirstServed(all), all));
    let plan = {}, moves = 0;
    for (let i = 1; i <= patients; i++) {
      const problem = { ...all, requests: all.requests.slice(0, i), current: plan };
      plan = decide(problem, false).plan;
      moves += measure(plan, problem).changed;
    }
    agent.push({ ...measure(plan, all), changed: moves });
  }
  return { patients, days, fcfs: summarise(fcfs), agent: summarise(agent) };
}

// Experiment 2: plan an empty day at once with all patients known.
function compareNewDays(patients, days) {
  const fcfs = [], agent = [];
  for (let seed = 1; seed <= days; seed++) {
    const problem = sampleProblem(patients, seed);
    fcfs.push(measure(firstComeFirstServed(problem), problem));
    agent.push(measure(decide(problem).plan, problem));
  }
  return { patients, days, fcfs: summarise(fcfs), agent: summarise(agent) };
}

// Experiment 3: change a planned day. Both methods start from the same plan.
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

// Experiment 4: how much work does each search do?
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
