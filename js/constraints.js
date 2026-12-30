// The rules every plan must follow.
//
// 1. The doctor offers the service (and is the doctor the patient asked for).
// 2. The appointment is inside working hours and outside breaks and absences.
// 3. The appointment is inside the patient's time window.
// 4. A doctor sees one patient at a time.
// 5. Only ROOMS appointments can run at the same moment.
//
// Rules 1 to 3 are about one patient, so they decide the domain.
// Rules 4 and 5 are between patients.
//
// problem = { doctors, requests, rooms, current }
// plan    = { requestId: { doctorId, start } }   (not in plan = waiting list)

function overlaps(startA, endA, startB, endB) {
  return startA < endB && startB < endA;
}

function sameSlot(a, b) {
  return Boolean(a && b && a.doctorId === b.doctorId && a.start === b.start);
}

// All slots allowed by rules 1 to 3, earliest first.
function getDomain(request, problem) {
  const slots = [];
  for (const doctor of problem.doctors) {
    if (!doctor.services.includes(request.serviceId)) continue;
    if (request.doctorId && request.doctorId !== doctor.id) continue;
    const first = Math.max(request.from, doctor.start);
    const last = Math.min(request.to, doctor.end) - request.minutes;
    for (let start = first; start <= last; start += STEP) {
      const end = start + request.minutes;
      const isBlocked = doctor.blocked.some(b => overlaps(start, end, b.from, b.to));
      if (!isBlocked) slots.push({ doctorId: doctor.id, start });
    }
  }
  return slots.sort((a, b) => a.start - b.start || a.doctorId - b.doctorId);
}

// Rules 4 and 5: can this request use this slot next to the rest of the plan?
function fits(request, slot, plan, problem) {
  const end = slot.start + request.minutes;
  const roomsUsed = {};
  for (const other of problem.requests) {
    const otherSlot = plan[other.id];
    if (!otherSlot || other.id === request.id) continue;
    const otherEnd = otherSlot.start + other.minutes;
    if (!overlaps(slot.start, end, otherSlot.start, otherEnd)) continue;
    if (otherSlot.doctorId === slot.doctorId) return false;
    // Count the rooms in use for every 15 minutes the two share.
    for (let t = Math.max(slot.start, otherSlot.start); t < Math.min(end, otherEnd); t += STEP) {
      roomsUsed[t] = (roomsUsed[t] || 0) + 1;
      if (roomsUsed[t] >= problem.rooms) return false;
    }
  }
  return true;
}

// Checks a finished plan against all five rules. Used by the tests.
function findViolations(plan, problem) {
  const errors = [];
  for (const request of problem.requests) {
    const slot = plan[request.id];
    if (!slot) continue;
    if (!getDomain(request, problem).some(s => sameSlot(s, slot))) errors.push(`${request.name}: slot not allowed`);
    if (!fits(request, slot, plan, problem)) errors.push(`${request.name}: clash`);
  }
  return errors;
}

// Appointments from the old plan that are still possible. Urgent patients are
// checked first, so if there are fewer rooms now, they keep their slot.
function keepValidSlots(problem) {
  const plan = {};
  const order = [...problem.requests].sort((a, b) => a.priority - b.priority || a.arrival - b.arrival);
  for (const request of order) {
    const old = problem.current[request.id];
    if (!old) continue;
    const allowed = getDomain(request, problem).some(s => sameSlot(s, old));
    if (allowed && fits(request, old, plan, problem)) plan[request.id] = old;
  }
  return plan;
}
