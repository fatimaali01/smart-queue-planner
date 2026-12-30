# Flow

## A new booking

1. **Input.** `submitRequest` in `main.js` reads the form.
2. **Priority.** Staff choose it. For patients, `priorityFor` in `clinic.js` applies the rules: 65 or over, or 5 or under, is High. Everyone else is Routine. Patients cannot mark themselves Urgent.
3. **Check.** `checkRequest` stops wrong names, dates, short windows and times when no doctor works.
4. **Problem.** `buildProblem` collects doctors, absences, requests and the current plan.
5. **AI.** `decide` in `agent.js` makes two plans:
   - `repairPlan` keeps valid appointments and uses A* for patients without a slot.
   - `planWholeDay` solves the CSP again, adding patients from urgent to routine.
6. **Decision.** `measure` calculates the cost of both. The cheaper plan wins. On a tie the repair wins.
7. **Save.** `replan` stores the plan and a log entry in `localStorage`.
8. **Output.** The screen is drawn again with the result, the reason and Undo.

A cancellation removes the request and continues from step 4.

## A doctor is absent

```mermaid
sequenceDiagram
  Staff->>main.js: doctor and hours
  main.js->>agent.js: decide with the absence added
  agent.js-->>Staff: both plans, costs and changes
  Staff->>main.js: approve
  main.js->>clinic.js: save absence and replan
  clinic.js->>localStorage: new plan
```

Nothing is saved before approval.

## Data

One JSON object with `users`, `requests`, `plans` (one per date), `absences` and `log`. A plan looks like `{ "12": { "doctorId": 1, "start": 570 } }`, where 570 is 9:30.
