# Decisions

### 1. Plain JavaScript instead of a framework
**Why:** the app has a few screens, runs without installing anything, and every line can be explained.
**Alternatives:** Python with Flask, or React. We started the planner in Python and dropped it because it added a server and libraries we did not need.
**Trade-off:** we write some page code by hand, and there is no shared server.

### 2. localStorage as the database
**Why:** a real database was not required and the data stays after closing the page.
**Alternatives:** SQLite, IndexedDB.
**Trade-off:** data exists only in one browser. Staff and patients must use the same browser to see each other's data. It is not secure enough for real patients.

### 3. Two planners and an agent that chooses
**Why:** A* repair changes few appointments but cannot move others to make space. The CSP can, but changes more. Neither is always best.
**Trade-off:** two algorithms run for every change. It still takes a fraction of a second.

### 4. MRV and forward checking
**Why:** see "Search effort" in `docs/RESULTS.md`. Plain backtracking often reaches the limit, with both ideas it rarely does.
**Trade-off:** forward checking does more work for each node.

### 5. Adding patients by priority
**Why:** a full day may have no solution for everyone. Adding urgent patients first means a routine patient cannot push out an urgent one.
**Trade-off:** it does not always find the plan that serves the most people.

### 6. Limits on both searches
**Why:** the number of combinations grows very fast. The CSP stops after 300 tries for each added patient, and A* places 4 patients at a time with at most 200 states.
**Trade-off:** A* is only proven cheapest inside one batch. The CSP may put someone on the waiting list although a solution exists.

### 7. Cost numbers
One point is one minute of waiting for a routine patient. Missing a patient always costs more than the longest wait, so a late slot is always better than none. We chose the numbers ourselves. A real clinic should set them with its doctors.

### 8. Approval for absences
An absence can move many people, so staff see the plan first. Bookings and cancellations apply at once and can be undone.

### 9. The baseline keeps existing slots
First come, first served could restart from zero after each change, but that would make it look worse than it is. Ours only places people who lost their slot.
