// How good is a plan? Lower cost is better.
// One point is one minute of waiting for a routine patient.

const WAIT_WEIGHT = { 1: 3, 2: 2, 3: 1 };          // urgent waiting counts 3 times
const MISS_COST = { 1: 5000, 2: 2000, 3: 800 };    // bigger than any possible wait
const MOVE_COST = 30;                              // changing a confirmed time
const DROP_COST = 300;                             // taking a confirmed slot away

// Cost of one patient getting this slot. slot = null means waiting list.
function requestCost(request, slot, current) {
  const old = current[request.id];
  if (!slot) return MISS_COST[request.priority] + (old ? DROP_COST : 0);
  const wait = slot.start - request.from;
  const moved = old && !sameSlot(old, slot);
  return wait * WAIT_WEIGHT[request.priority] + (moved ? MOVE_COST : 0);
}

function planCost(plan, problem) {
  return problem.requests.reduce((sum, r) => sum + requestCost(r, plan[r.id], problem.current), 0);
}

// The numbers shown on screen.
function measure(plan, problem) {
  const booked = problem.requests.filter(r => plan[r.id]);
  const missed = problem.requests.filter(r => !plan[r.id]);
  const totalWait = booked.reduce((sum, r) => sum + plan[r.id].start - r.from, 0);
  const hadSlot = r => Boolean(problem.current[r.id]);
  return {
    booked: booked.length,
    missed: missed.length,
    urgentMissed: missed.filter(r => r.priority === URGENT).length,
    wait: booked.length ? totalWait / booked.length : 0,
    changed: booked.filter(r => hadSlot(r) && !sameSlot(problem.current[r.id], plan[r.id])).length
      + missed.filter(hadSlot).length,
    cost: planCost(plan, problem)
  };
}
