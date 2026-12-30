# Reflection

## What the results show

On busy days the agent misses far fewer patients than first come, first served. It pays for this: the average wait is longer, because it also serves patients who are hard to place, and more appointments move when a doctor is absent. On quiet days both methods are almost the same. See [docs/RESULTS.md](docs/RESULTS.md).

## Challenges

- **Speed:** A* took minutes when it had to place a full day. It now places 4 patients at a time with a limit on the states.
- **Fairness:** one urgent booking could move many confirmed patients. Now it moves at most 2, only less urgent ones, and nobody loses their slot.
- **Simplicity:** the first version had more screens than we needed. We removed the compare screen and the re-plan button.
- **Changing rooms:** with fewer rooms, two old appointments could both be kept although only one fits. The check now includes rooms.

## Limitations

- All data is synthetic and the cost numbers are our own choice.
- Appointments never run late and nobody fails to arrive.
- Data stays in one browser, and login there is a demonstration, not real security.
- Both searches have limits, so the plan is good but not proven to be the best.
- A patient's time can move inside their window without asking them first. They are told, but only inside the app or by a call from staff.

## Possible improvements

- A server and shared database
- Uncertain appointment lengths and no-shows, using probability
- Messages to patients when their time changes

## Lessons learned

- The plan with the lowest cost is not always the one people accept. Fairness needed its own rule.
- Neither search is best for everything. A* suits small repairs, the CSP suits planning a whole day.
- The order of choices matters: MRV and forward checking cut the search from about 3304 to 159 nodes on average.
- A baseline is needed to judge a result. It showed where the agent helps and also that patients wait longer.
- Trying the app by hand found problems that the automatic tests did not.
