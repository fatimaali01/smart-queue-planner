// Run with: node --test tests/
const test = require("node:test");
const assert = require("node:assert");
const app = require("./load.js");

const patient = (id, changes = {}) => ({
  id, name: "P" + id, serviceId: 1, minutes: 30, priority: 3,
  from: 540, to: 600, doctorId: null, arrival: id, ...changes
});
const problem = (requests, changes = {}) => ({ doctors: app.DOCTORS, requests, rooms: 2, current: {}, ...changes });

test("domain respects service, window, lunch and working hours", () => {
  const p = problem([patient(1, { serviceId: 3, minutes: 45, from: 540, to: 960 })]);
  const slots = app.getDomain(p.requests[0], p);
  assert.ok(slots.every(s => s.doctorId === 3));                         // only dentist
  assert.strictEqual(slots[0].start, 600);                               // she starts at 10:00
  assert.ok(slots.every(s => s.start + 45 <= 780 || s.start >= 840));    // not in lunch
  assert.strictEqual(slots[slots.length - 1].start, 915);                // done by 16:00
});

test("a window that is too short gives an empty domain and a missed patient", () => {
  const p = problem([patient(1, { from: 540, to: 555 })]);
  assert.deepStrictEqual(app.getDomain(p.requests[0], p), []);
  assert.deepStrictEqual(app.decide(p).plan, {});
});

test("same doctor cannot see two patients, back to back is allowed", () => {
  const p = problem([patient(1), patient(2)]);
  const plan = { 1: { doctorId: 1, start: 540 } };
  assert.ok(!app.fits(p.requests[1], { doctorId: 1, start: 555 }, plan, p));
  assert.ok(app.fits(p.requests[1], { doctorId: 1, start: 570 }, plan, p));
});

test("room limit is respected", () => {
  const p = problem([patient(1), patient(2), patient(3)]);
  const plan = { 1: { doctorId: 1, start: 600 }, 2: { doctorId: 2, start: 600 } };
  assert.ok(!app.fits(p.requests[2], { doctorId: 3, start: 600 }, plan, p));
  assert.ok(app.fits(p.requests[2], { doctorId: 3, start: 630 }, plan, p));
});

test("every planner returns valid plans on 30 random days", () => {
  for (let seed = 1; seed <= 30; seed++) {
    const p = app.sampleProblem(8 + seed, seed);
    for (const plan of [app.firstComeFirstServed(p), app.planWholeDay(p, { nodes: 0 }),
      app.repairPlan(p, { nodes: 0 })]) {
      assert.deepStrictEqual(app.findViolations(plan, p), []);
    }
  }
});

test("backtracking solves a case where first come first served fails", () => {
  // Patient 1 is flexible but takes 9:00, the only time patient 2 can come.
  const oneDoctor = [app.DOCTORS[0]];
  const p = problem([patient(1, { to: 660 }), patient(2, { to: 570 })], { doctors: oneDoctor });
  assert.strictEqual(Object.keys(app.firstComeFirstServed(p)).length, 1);
  assert.strictEqual(Object.keys(app.planWholeDay(p, { nodes: 0 })).length, 2);
});

test("an urgent patient wins the only slot", () => {
  const p = problem([patient(1, { to: 570 }), patient(2, { to: 570, priority: 1 })], { doctors: [app.DOCTORS[0]] });
  assert.deepStrictEqual(Object.keys(app.decide(p).plan), ["2"]);
});

test("A* finds the same cost as trying every combination", () => {
  for (let seed = 1; seed <= 25; seed++) {
    const p = app.sampleProblem(3, seed);
    p.requests.forEach(r => { r.serviceId = 1; r.minutes = 30; r.doctorId = 1; r.from = 540; r.to = 630; });
    let best = Infinity;
    const tryAll = (i, plan) => {
      if (i === 3) { best = Math.min(best, app.planCost(plan, p)); return; }
      const r = p.requests[i];
      tryAll(i + 1, plan);
      for (const s of app.getDomain(r, p)) if (app.fits(r, s, plan, p)) tryAll(i + 1, { ...plan, [r.id]: s });
    };
    tryAll(0, {});
    const stats = { nodes: 0 };
    assert.strictEqual(app.planCost(app.repairPlan(p, stats), p), best);
    assert.ok(!stats.limitReached);
  }
});

test("a cancellation gives the free slot to a waiting patient and moves nobody", () => {
  const p = problem([patient(2, { to: 570 }), patient(3, { from: 570, to: 600 })],
    { doctors: [app.DOCTORS[0]], current: { 3: { doctorId: 1, start: 570 } } });
  const { plan } = app.decide(p);
  assert.deepStrictEqual(plan[2], { doctorId: 1, start: 540 });
  assert.deepStrictEqual(plan[3], { doctorId: 1, start: 570 });
});

test("when a doctor is absent, nobody is left in the absent time", () => {
  const before = app.sampleProblem(20, 4);
  const doctors = app.DOCTORS.map(d => d.id === 2 ? { ...d, blocked: [{ from: 540, to: 960 }] } : d);
  const p = { ...before, doctors, current: app.decide(before).plan };
  const { plan } = app.decide(p);
  assert.deepStrictEqual(app.findViolations(plan, p), []);
  assert.ok(Object.values(plan).every(s => s.doctorId !== 2));
});

test("the agent never picks the more expensive plan", () => {
  for (let seed = 1; seed <= 20; seed++) {
    const p = app.sampleProblem(22, seed);
    const d = app.decide(p);
    assert.strictEqual(app.planCost(d.plan, p), Math.min(...d.options.map(o => o.numbers.cost)));
  }
});

test("a slot is always cheaper than a missed appointment", () => {
  for (const priority of [1, 2, 3]) {
    const r = patient(1, { priority, from: 540, to: 960 });
    assert.ok(app.requestCost(r, { doctorId: 1, start: 945 }, { 1: { doctorId: 1, start: 540 } }) < app.requestCost(r, null, {}));
  }
});

test("calendar file has the right times and escapes commas", () => {
  const ics = app.makeCalendar([{ id: 7, date: "2027-01-05", start: 570, minutes: 45, title: "Dental, Ali", place: "Clinic" }]);
  assert.ok(ics.includes("DTSTART:20270105T093000\r\n"));
  assert.ok(ics.includes("DTEND:20270105T101500\r\n"));
  assert.ok(ics.includes("SUMMARY:Dental\\, Ali"));
});

test("sample patients always have at least one possible slot", () => {
  for (let seed = 1; seed <= 50; seed++) {
    const p = app.sampleProblem(28, seed);
    assert.ok(p.requests.every(r => app.getDomain(r, p).length > 0));
  }
});

test("one booking moves at most 2 patients, all less urgent, and nobody loses a slot", () => {
  let moves = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const before = app.sampleProblem(20, seed);
    const priority = 1 + seed % 3;
    const extra = patient(999, { priority, from: 600, to: 660 });
    const p = { ...before, requests: [...before.requests, extra], current: app.decide(before).plan };
    const { plan } = app.decide(p, false);
    assert.deepStrictEqual(app.findViolations(plan, p), []);
    const changed = before.requests.filter(r => p.current[r.id] &&
      JSON.stringify(p.current[r.id]) !== JSON.stringify(plan[r.id]));
    assert.ok(changed.length <= app.MAX_MOVES);
    assert.ok(changed.every(r => plan[r.id]));
    moves += changed.length;
  }
  assert.ok(moves > 0); // the rule was really used
});

test("a routine booking never moves anyone", () => {
  for (let seed = 1; seed <= 20; seed++) {
    const before = app.sampleProblem(20, seed);
    const current = app.decide(before).plan;
    const waiting = before.requests.filter(r => !current[r.id]);
    const p = { ...before, current,
      requests: [...before.requests.filter(r => !waiting.includes(r)), patient(999, { from: 600, to: 660 })] };
    const { plan } = app.decide(p, false);
    for (const id in current) assert.deepStrictEqual(plan[id], current[id]);
  }
});

test("a patient who goes to the waiting list is not listed as a change", () => {
  const p = problem([patient(1, { to: 570 }), patient(2, { to: 570 })],
    { doctors: [app.DOCTORS[0]], current: { 1: { doctorId: 1, start: 540 } } });
  const decision = app.decide(p, false);
  assert.strictEqual(decision.plan[2], undefined);
  assert.deepStrictEqual(decision.changes, []);
});

test("a waiting patient is offered a free slot with another doctor", () => {
  const p = problem([patient(1, { to: 570 }), patient(2, { to: 570, doctorId: 1 })],
    { current: { 1: { doctorId: 1, start: 540 } } });
  const { plan } = app.decide(p, false);
  assert.strictEqual(plan[2], undefined); // the agent respects the wish
  assert.deepStrictEqual(app.otherDoctorSlot(p.requests[1], plan, p), { doctorId: 2, start: 540 });
  assert.strictEqual(app.otherDoctorSlot(p.requests[0], plan, p), null);
});

test("with fewer rooms the urgent patient keeps the slot and the rules still hold", () => {
  const requests = [patient(1, { from: 600, to: 630, doctorId: 1 }), patient(2, { from: 600, to: 630, doctorId: 2, priority: 1 })];
  const current = { 1: { doctorId: 1, start: 600 }, 2: { doctorId: 2, start: 600 } };
  const p = problem(requests, { rooms: 1, current });
  const { plan } = app.decide(p, false);
  assert.deepStrictEqual(plan, { 2: { doctorId: 2, start: 600 } });
  assert.deepStrictEqual(app.findViolations(plan, p), []);
});
