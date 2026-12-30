# Contributions

We are a team of two, agreed with our teacher. The table follows the commit history. We built the project with Claude Code, see [AI_USAGE.md](AI_USAGE.md).

| Member | GitHub account | Responsible for | Work done |
|---|---|---|---|
| Fatima Ali | fatimaali01 | Planner, first version of the app, evaluation | Prototype, CSP, A* and agent, first come first served baseline, tests, calendar export, login and booking, staff and patient screens, fairness rule for urgent bookings, live updates between tabs, main documents |
| Hamna | hamnasamar | Settings, manual test cases, redesign | Hours and rooms section, Settings screen with reset, manual test cases, blue design, new layout of the Schedule, Patients, Doctors, login and patient pages, phone and tablet layout |

## Ideas for later

Not part of this submission. Each one would get its own branch and pull request.

- [ ] Let staff change the lunch time of each doctor in Hours and rooms
- [ ] Search and priority filter on the Patients screen
- [ ] Let staff edit a request instead of cancelling and adding it again
- [ ] No-show button, with a no-show count in the numbers
- [ ] Print layout for the daily schedule
- [ ] Least constraining value ordering in the CSP, compared with the current order
- [ ] Tests for `clinic.js` and `auth.js`
- [ ] Try other cost numbers and describe the effect on the results
- [ ] Patient profile screen with change password

## How to work

1. `git pull`, then `git checkout -b your-task`
2. Commit from your own account while you work
3. Run `npm test`
4. Push and open a pull request for the other member to review
