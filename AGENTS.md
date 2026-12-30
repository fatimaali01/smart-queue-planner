# Notes for AI coding agents

Clinic appointment planner for a university AI course. Students must be able to explain every line, so simple code is more important than clever code.

## Structure

- Planner: `data.js`, `constraints.js`, `cost.js`, `csp.js`, `astar.js`, `agent.js`
- App: `storage.js`, `auth.js`, `clinic.js`, `screens.js`, `main.js`, `calendar.js`
- Baseline and experiments, not part of the app: `tests/fcfs.js`, `tests/evaluation.js`
- Files share global functions. Script order in `index.html` matters.

## Rules

- No frameworks, packages or build step. `index.html` must open directly.
- Planner files must not use `document` or `localStorage`.
- Hard constraints live only in `constraints.js`, cost numbers only in `cost.js`.
- Every change to a day goes through `replan()` or `savePlan()` in `clinic.js`.
- Bookings and cancellations must keep the fairness rules in `docs/SPEC.md`.
- Put user text through `safe()` before adding it to HTML.
- Times are minutes after midnight on a 15 minute grid.
- Use invented patient data only.

## Before finishing

Run `npm test`. After a planner change also run `npm run evaluate` and update the documents if the numbers changed. Never write results by hand.
