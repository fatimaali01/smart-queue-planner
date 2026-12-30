# Specification

**Problem.** Give each patient of a clinic day a doctor and a time, and fix the plan when something changes.

**Input.** Requests (service, priority, available from, finished by, optional doctor), doctors (hours, lunch, services, absences) and the number of rooms.

**Output.** A slot or a place on the waiting list for each patient, the reason for the decision and a list of changes.

## Hard constraints

1. The doctor offers the service, and is the one asked for if the patient chose one.
2. The appointment is inside the doctor's hours, not in lunch or an absence.
3. The appointment is inside the patient's time window.
4. A doctor sees one patient at a time.
5. No more rooms are in use at once than the clinic has. The start value is 2 and staff can change it.

## Fairness rules for bookings and cancellations

- At most 2 confirmed patients may move for one change.
- Only patients who are less urgent than the one being placed can move.
- They always get another time inside their own window.
- A patient whose time changed must be informed.

## Goals, as costs

Few missed patients (urgent most of all), short waits, few changes to confirmed times.

## Assumptions

- Bookings are for tomorrow up to 30 days ahead.
- Service length is fixed and patients arrive on time.
- "Wait" is the time between "available from" and the start of the appointment.

## Acceptance tests

| Test | Checked by |
|---|---|
| No plan breaks a hard constraint on 30 random days | `tests/planner.test.js` |
| An urgent patient wins the only slot | `tests/planner.test.js` |
| A free slot goes to a waiting patient after a cancellation | `tests/planner.test.js` |
| Nobody stays with an absent doctor | `tests/planner.test.js` |
| One booking moves at most 2 less urgent patients and nobody loses a slot | `tests/planner.test.js` |
| A routine booking never moves anyone | `tests/planner.test.js` |
| A* finds the cheapest answer on small cases | `tests/planner.test.js` |
| Fewer missed patients than first come, first served on busy days | `docs/RESULTS.md` |
