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
**Trade-off:** more code than a single method.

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

### 8. Fairness: a booking may not re-plan the day
**Why:** at first one urgent booking could move many confirmed patients. When we tested the app this felt unfair. Now one change moves at most 2 patients, only less urgent ones, and nobody loses their slot.
**Trade-off:** an urgent patient may go on the waiting list when moving more people would have helped. After cancellations the average wait also improves less than before, because nobody is moved just to save time.

### 9. Staff choose for big changes
An absence can move many people, so staff see both plans and choose. Bookings and cancellations apply at once and can be undone.

### 10. Telling patients
A moved patient sees the old and new time in their account, and staff get a list to call. If a time changes twice before the patient is told, the notice still shows the time they know.
**Trade-off:** no SMS or email, because that needs a server.

### 11. The chosen doctor is a hard rule, but we offer others
**Why:** a patient waited for one doctor while another was free at the same time, and the screen did not say so. Now staff and the patient see a button for that slot.
**Trade-off:** somebody has to press it. Booking another doctor automatically would ignore what the patient asked for.

### 12. Fewer screens
**Why:** we removed the Re-plan day button, the Compare screen and the sample day because they made the app harder to follow. The baseline comparison is now only in `tests/`.
**Trade-off:** without re-planning, booking one by one misses more patients than planning the whole day at once (sections 1 and 2 of `docs/RESULTS.md`).

### 13. Rooms and hours are settings
**Why:** the number of rooms was fixed in the code. The planner already takes it as an input, so staff can now change it in the Doctors screen.
**Trade-off:** the settings count for every day. For a single day staff use an absence. With fewer rooms or shorter hours some patients can lose their slot, so staff see who and can undo.

### 14. The baseline keeps existing slots
First come, first served could restart from zero after each change, but that would make it look worse than it is. Ours only places people who lost their slot.
