# Manual test cases

Steps to test the app by hand, with the expected result after each arrow. The automatic tests are in `tests/` and run with `npm test`.

- The service is **General checkup** unless a step says otherwise.
- Follow the order below and start each group on an **empty day** (press **›**).
- Use invented names only.

## Start

- Log in as staff, then Settings → **Reset all data** → **OK** → everything is empty

## 1. Login

- Wrong password → "Email or password is wrong."
- Staff login → Schedule opens

## 2. Main flow

All with Dr. Sara Khan.

- Add Ali, Routine, 9:00–12:00 → gets 9:00
- Add Sana, Urgent, 9:00–9:30 → gets 9:00, Ali moves to 9:30
- Add Omar, Routine, 9:00–9:30 → waiting list
- Cancel Sana → Omar gets 9:00
- Press **Informed** for Ali and Omar → the list disappears

## 3. Two urgent patients

Both 9:00–9:30 with Dr. Sara Khan.

- Add Zara, Urgent → gets 9:00
- Add Usman, Urgent → waiting list
- Press **Book 9:00 with Dr. Ahmed Raza** → Usman gets 9:00

## 4. Doctor absent

- Add Rabia, Routine, 9:00–12:00, Dr. Sara Khan → gets 9:00
- Add Saad, Routine, 9:00–9:30, Any doctor → 9:00 with Dr. Ahmed Raza
- Dr. Ahmed Raza away 9:00–12:00, preview → A* costs 1100, CSP costs 90 and is recommended
- Use the CSP plan → Saad 9:00, Rabia 9:30, both with Dr. Sara Khan
- Press **Undo** → everything goes back

## 5. Wrong inputs

Each one shows an error and saves nothing.

- Empty name
- 13:00–14:00 (lunch)
- Dental, 10:00–10:30 (needs 45 minutes)
- Dental with Dr. Sara Khan (not offered)
- Same name twice on one day (the second one is refused)

## 6. Patient account

- Create an account with a 5-letter password → error
- Use 8 or more characters → account opens
- Request an empty day, age 30, 9:00–12:00, Dr. Sara Khan → 9:00, Routine
- As staff, add Maryam, Urgent, 9:00–9:30, Dr. Sara Khan, same day → gets 9:00
- Log in as the patient again → "Your time has changed", 9:00 → 9:30
- Request another date, age 70 → High priority

## 7. General

- Refresh the page → data is still there
- Two tabs of the same browser, book in one → the other updates by itself
- **Export calendar** → an `.ics` file downloads
- Narrow window → menu moves to the bottom

## 8. Reset

- **Reset all data**, then **Cancel** → nothing changes
- **Reset all data**, then **OK** → requests and absences show 0, rooms show 2
- Press **Undo** → all data is back
- Reset again → empty, ready for the next group

## 9. Hours and rooms

All Routine, 10:00–10:30.

- Add Hina, Dr. Sara Khan → gets 10:00
- Add Bilal, Dr. Ahmed Raza → gets 10:00
- Add Noor, Vaccination, Dr. Nadia Malik → waiting list, "A doctor is free, but all rooms are full"
- Set rooms to **3** and save → Noor gets 10:00
- Set rooms to **1** and save → only Hina keeps her slot
- Press **Undo** → all three are back at 10:00
- Set Dr. Sara Khan to start at **11:00** and save → Hina on the waiting list, "Dr. Sara Khan is not working at this time"
- Set Dr. Ahmed Raza to start and finish at **15:00** → error, must finish at least one hour after starting

## Finish

- **Reset all data** → rooms, hours and records are back to default
