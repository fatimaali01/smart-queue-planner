# Reflection

## What the results show

On busy days the agent misses far fewer patients than first come, first served. It pays for this: the average wait is longer, because it also serves patients who are hard to place, and more appointments move when a doctor is absent. On quiet days both methods are almost the same. See [docs/RESULTS.md](docs/RESULTS.md).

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

_Each member writes a few sentences here in their own words._
