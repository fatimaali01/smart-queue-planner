// BASELINE: first come, first served.
// Go through the queue in booking order and give the earliest free slot.
// Patients who already have a valid slot keep it.

function firstComeFirstServed(problem) {
  const plan = keepValidSlots(problem);
  const queue = [...problem.requests].sort((a, b) => a.arrival - b.arrival);
  for (const request of queue) {
    if (plan[request.id]) continue;
    const slot = getDomain(request, problem).find(s => fits(request, s, plan, problem));
    if (slot) plan[request.id] = slot;
  }
  return plan;
}
