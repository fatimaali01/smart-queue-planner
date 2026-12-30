# Evaluation results

Made by `node tests/run-evaluation.js`. Every row is the average of 40 synthetic days (seeds 1 to 40).
Lower is better everywhere. FCFS means first come, first served.

## 1. Planning a new day

| Patients | Method | Missed | Urgent missed | Average wait (min) | Appointments changed | Cost |
|---|---|---|---|---|---|---|
| 12 | FCFS | 0.4 | 0.2 | 14.7 | 0.0 | 1638 |
| 12 | Our agent | 0.2 | 0.1 | 15.0 | 0.0 | 965 |
| 20 | FCFS | 1.9 | 0.9 | 27.8 | 0.0 | 6695 |
| 20 | Our agent | 0.5 | 0.2 | 37.4 | 0.0 | 2408 |
| 28 | FCFS | 5.0 | 1.8 | 42.6 | 0.0 | 14746 |
| 28 | Our agent | 2.4 | 0.4 | 63.3 | 0.0 | 5797 |

## 2. Changing a planned day (20 patients)

Both methods start from the same plan.

| Event | Method | Missed | Urgent missed | Average wait (min) | Appointments changed | Cost |
|---|---|---|---|---|---|---|
| 3 cancellations | FCFS | 0.4 | 0.2 | 36.9 | 0.0 | 2218 |
| 3 cancellations | Our agent | 0.4 | 0.2 | 31.0 | 1.7 | 2155 |
| Doctor absent 9:00 to 13:00 | FCFS | 2.5 | 0.7 | 58.3 | 4.3 | 7683 |
| Doctor absent 9:00 to 13:00 | Our agent | 1.2 | 0.5 | 64.3 | 9.8 | 5291 |

## 3. Search effort

Backtracking rows: find slots for about 20 patients, limit 5000. Last two rows: place 3 patients, limit 1000.

| Search | Average nodes | Finished within limit |
|---|---|---|
| Plain backtracking | 3303.9 | 15 of 40 |
| Backtracking + MRV | 495.8 | 37 of 40 |
| Backtracking + MRV + forward checking | 158.7 | 39 of 40 |
| Uniform-cost search | 8.1 | 40 of 40 |
| A* | 3.1 | 40 of 40 |
