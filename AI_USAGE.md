# AI usage

**Tool:** Claude Code (Anthropic), in the desktop app.

AI wrote most of the first version of the code, tests and documents from our instructions. Each member must read and understand it, and add their own prompts and changes below.

## Representative prompts

| Prompt (shortened) | Result |
|---|---|
| "I have this university project, the document is attached with all the rules, so build it." | Plan for option C04 and a first planner in Python |
| "Don't use an advanced tech stack like Flask, as it will be difficult to defend or explain." | Python was removed and everything was rewritten in plain JavaScript |
| "I don't think it's fair to move all the slots with one urgency, and that toast shows a long detail that is hard to remember." | Limit of 2 moves per change, and a before and after table instead of the pop-up |
| "Patients would already have confirmation, so we have to update them as well." | Notice for the patient and a list of patients to inform |
| "Waiting list is not cleared instantly. Make sure data reflects instantly." | Offer of another free doctor, waiting list moved to the top, and live updates between tabs |
| "Remove re-plan day and compare, they are making things complicated." | Both removed from the app, together with the sample day |
| "So 2 rooms are hardcoded? Should be a section in doctors tab." | Hours and rooms section in the Doctors screen |
| "Calm medical blue" (Hamna, redesign) | New colours and heading font in `css/style.css` |
| "Start on Schedule" (Hamna, redesign) | Slim numbers row, whole day on one screen, lists beside the appointments |
| "Start on Patients" (Hamna, redesign) | Shorter form, waiting patients first in the list, quieter Cancel buttons |
| "Start on Doctors" (Hamna, redesign) | Doctors in one row, absence form on top, forms that fit on tablets |
| "Do login page first" (Hamna, redesign) | Labelled colour boxes, form in a card, password rule shown early |
| "Check the patient's own page on every screen size and fix what doesn't fit" (Hamna, redesign) | Appointment time above the details on phones, wider date box, link to the changed appointment |

## Problems found and corrected

| Problem | How it was found | Fix |
|---|---|---|
| A* took minutes when it had to place a full day | Timing it on sample days | Place 4 patients at a time and limit the states |
| Some sample patients were only free during lunch, so no plan could help them | A patient stuck on the waiting list on the Schedule screen | Such samples are skipped, and the form refuses impossible times |
| One urgent booking could move many confirmed patients | Fatima, while testing the app | `makeRoom` with a fixed limit, and two new tests |
| The app crashed when a new patient went to the waiting list | Testing from an empty day | `listChanges` skips patients who had no slot before and after, plus a new test |
| The results only showed planning a whole day at once, but the app books one by one | Checking the results after removing re-planning | New experiment for one by one booking |
| With fewer rooms, two old appointments could both be kept although only one fits | Adding the rooms setting | `keepValidSlots` now also checks rooms, urgent patients first, plus a new test |
| The waiting list did not say why someone was waiting | Testing a doctor absence | Each patient now shows a reason |

## How the code was checked

- 19 automatic tests, including one that compares A* with trying every combination
- `findViolations` checks finished plans separately from the planners
- Login, booking, undo, absence and export tried in the browser at phone, tablet and desktop sizes

## Limits of AI help

The AI's first design was more complicated than we could explain, so we asked for a simpler one.
