# Architecture

```mermaid
flowchart TD
  UI[main.js and screens.js<br>clicks, forms, HTML] --> AUTH[auth.js<br>login]
  UI --> CLINIC[clinic.js<br>book, cancel, absence]
  CLINIC --> AGENT[agent.js<br>repair, or compare two plans]
  AGENT --> ASTAR[astar.js<br>repair]
  AGENT --> CSP[csp.js<br>plan whole day]
  ASTAR --> RULES[constraints.js and cost.js]
  CSP --> RULES
  FCFS[tests/fcfs.js<br>baseline] --> RULES
  EVAL[tests/evaluation.js] --> AGENT
  EVAL --> FCFS
  CLINIC --> DB[(storage.js<br>localStorage)]
  AUTH --> DB
  UI --> CAL[calendar.js<br>.ics export]
```

The planner files do not use the page or the database. That is why the same code runs in the browser and in the tests.

## Course topics

| Topic | Role | Where | Evidence |
|---|---|---|---|
| Constraint satisfaction | The rules for every booking, and planning the whole day with backtracking, MRV and forward checking when a doctor is absent | `js/csp.js`, `js/constraints.js` | Test "backtracking solves a case where first come first served fails"; search effort in RESULTS |
| Informed search | A* places patients who have no slot. If an urgent or high patient still has none, `makeRoom` uses A* to move 1 or 2 less urgent patients | `js/astar.js` | Test "A* finds the same cost as trying every combination"; A* against uniform-cost search in RESULTS |
| Agents / PEAS | Utility-based agent. Repairs small changes, and compares two plans when a doctor is absent | `js/agent.js`, `js/cost.js` | Test "the agent never picks the more expensive plan" |

### PEAS

| | |
|---|---|
| Performance | Few missed patients, short waits, few changes |
| Environment | One clinic day with doctors, rooms and patients |
| Actuators | Book, move or drop an appointment |
| Sensors | Requests, cancellations, absences |

Treated as fully observable and deterministic. It changes only between decisions.
