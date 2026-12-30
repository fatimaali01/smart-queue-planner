# Flow

## A new booking

1. **Input.** `submitRequest` in `main.js` reads the form.
2. **Priority.** Staff choose it. For patients, `priorityFor` in `clinic.js` applies the rules: 65 or over, or 5 or under, is High. Everyone else is Routine. Patients cannot mark themselves Urgent.
3. **Check.** `checkRequest` stops wrong names, dates, short windows and times when no doctor works.
4. **Problem.** `buildProblem` collects doctors, absences, requests and the current plan.
5. **AI.** `decide` in `agent.js` calls `repairPlan`. It keeps every valid appointment and uses A* for patients without a slot.
6. **Making room.** If an urgent or high patient still has no slot, `makeRoom` tries to move 1, then 2 less urgent patients.
7. **Save.** `savePlan` stores the plan and a log entry in `localStorage`. `updateNotice` marks patients whose time changed.
8. **Output.** A card shows who changed, with the time before and now, and Undo. It stays until staff press Done.
9. **Inform.** Changed patients are listed under "Patients to inform" and see a notice in their own account. The notice goes away when the patient or staff confirm it.

A cancellation removes the request and continues from step 4.

If a waiting patient asked for one doctor and another doctor is free, `otherDoctorSlot` finds that slot and the screen offers it. The agent never takes it without asking. After a yes, `acceptAnyDoctor` removes the wish and the flow continues from step 4.

When one tab saves, the browser sends a `storage` event to the other tabs. They load the new data and draw their screen again.

## A doctor is absent

Here `decide` also calls `planWholeDay`, which solves the CSP again from urgent to routine. `measure` calculates the cost of both plans and the cheaper one is recommended.

```mermaid
sequenceDiagram
  Staff->>main.js: doctor and hours
  main.js->>agent.js: decide with the absence added
  agent.js-->>Staff: both plans, costs and changes
  Staff->>main.js: choose a plan
  main.js->>clinic.js: save the chosen plan
  clinic.js->>localStorage: new plan
```

Nothing is saved before staff choose.

## Hours or rooms change

`submitSettings` reads the form and `saveSettings` stores it. Then `replan` runs for every future day with bookings. `keepValidSlots` keeps appointments that are still possible, urgent patients first, and A* looks for new slots for the others. Staff see all changes and can undo.

## Reset

`resetAll` asks for confirmation, then `resetDb` saves an empty database with default hours, 2 rooms and the two demo accounts. The first start of the app uses the same function. Undo works until the next change.

## Data

One JSON object with `users`, `requests`, `plans` (one per date), `absences`, `settings` (rooms and hours) and `log`. A plan looks like `{ "12": { "doctorId": 1, "start": 570 } }`, where 570 is 9:30.
