# Evaluation results

Made by `node tests/run-evaluation.js`. Every row is the average of 40 synthetic days (seeds 1 to 40).
Lower is better everywhere. FCFS means first come, first served.

## 1. Patients book one by one (how the app works)

| Patients | Method | Missed | Urgent missed | Average wait (min) | Appointments changed | Cost |
|---|---|---|---|---|---|---|
| 12 | FCFS | 0.2 | 0.1 | 14.5 | 0.0 | 1038 |
| 12 | Our agent | 0.1 | 0.0 | 15.8 | 0.2 | 340 |
| 20 | FCFS | 1.7 | 0.8 | 28.2 | 0.0 | 5884 |
| 20 | Our agent | 0.7 | 0.1 | 34.2 | 1.3 | 1979 |
| 28 | FCFS | 4.8 | 1.4 | 43.3 | 0.0 | 13089 |
| 28 | Our agent | 3.5 | 0.5 | 52.2 | 2.5 | 7339 |

## 2. Planning a whole day at once

All patients are known before planning starts. The app only plans a whole day when a doctor is absent.

| Patients | Method | Missed | Urgent missed | Average wait (min) | Appointments changed | Cost |
|---|---|---|---|---|---|---|
| 12 | FCFS | 0.2 | 0.1 | 14.5 | 0.0 | 1038 |
| 12 | Our agent | 0.0 | 0.0 | 14.8 | 0.0 | 239 |
| 20 | FCFS | 1.7 | 0.8 | 28.2 | 0.0 | 5884 |
| 20 | Our agent | 0.1 | 0.0 | 38.4 | 0.0 | 1123 |
| 28 | FCFS | 4.8 | 1.4 | 43.3 | 0.0 | 13089 |
| 28 | Our agent | 2.3 | 0.0 | 63.2 | 0.0 | 4052 |

## 3. Changing a planned day (20 patients)

Both methods start from the same plan.

| Event | Method | Missed | Urgent missed | Average wait (min) | Appointments changed | Cost |
|---|---|---|---|---|---|---|
| 1 urgent booking | FCFS | 0.6 | 0.5 | 38.2 | 0.0 | 3553 |
| 1 urgent booking | Our agent | 0.3 | 0.2 | 39.8 | 0.3 | 2132 |
| 3 cancellations | FCFS | 0.1 | 0.0 | 38.0 | 0.0 | 932 |
| 3 cancellations | Our agent | 0.1 | 0.0 | 38.0 | 0.0 | 932 |
| Doctor absent 9:00 to 13:00 | FCFS | 2.2 | 0.5 | 61.0 | 4.4 | 6744 |
| Doctor absent 9:00 to 13:00 | Our agent | 0.9 | 0.3 | 66.0 | 9.6 | 4182 |

## 4. Search effort

Backtracking rows: find slots for about 20 patients, limit 5000. Last two rows: place 3 patients, limit 1000.

| Search | Average nodes | Finished within limit |
|---|---|---|
| Plain backtracking | 3304.4 | 15 of 40 |
| Backtracking + MRV | 501.1 | 37 of 40 |
| Backtracking + MRV + forward checking | 159.0 | 39 of 40 |
| Uniform-cost search | 7.9 | 40 of 40 |
| A* | 3.1 | 40 of 40 |
