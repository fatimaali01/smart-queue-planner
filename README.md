# Smart Queue and Appointment Planner

Complex Computing Problem, option **C04**. Introduction to Artificial Intelligence, UMT.

## The problem

Many clinics serve patients in the order they book. A flexible patient can take the only time an urgent patient could come, and when a doctor is absent the whole day has to be planned again by hand.

This web app plans a clinic day with time windows, priorities, doctor hours and limited rooms. When something changes, an agent repairs the plan while respecting confirmed appointments. When a doctor is absent it compares two plans, and staff choose.

## Features

- Staff and patient accounts with login
- Patients say when they are free and get a time, or join the waiting list
- Staff see the schedule, waiting list and every decision with its reason
- Fair changes: one booking can move at most 2 less urgent patients, and nobody loses their slot
- A before and after table for every change
- Patients see when their time changed, and staff get a list of patients to inform
- Staff can change the number of rooms and each doctor's working hours
- Settings screen to reset all data to the start
- Doctor absences: see two possible plans and choose one
- Undo for the last staff change
- Waiting patients are offered a free slot with another doctor
- All open tabs of the same browser update at once
- Calendar export (`.ics`) for one appointment or the whole day
- Works on phones, tablets and computers

## Run it

Open `index.html` in a browser. There is nothing to install.

If your browser blocks local files, run a small server in this folder and open http://localhost:8000:

    python3 -m http.server 8000

### Demo accounts

| Role | Email | Password |
|---|---|---|
| Staff | staff@clinic.test | staff1234 |
| Patient | patient@clinic.test | patient1234 |

These are created the first time the app opens. There are no patients yet, so add your own. To start again, log in as staff and use **Settings → Reset all data**.

## Tests and evaluation

These need Node.js 18 or newer. There are no packages to install.

    npm test
    npm run evaluate

`evaluate` writes [docs/RESULTS.md](docs/RESULTS.md) and the files in `samples/`.

## Technology

HTML, CSS and JavaScript without frameworks. Data is kept in the browser's `localStorage`.

**Explored beyond class**

| Tool | Used for | Limitation |
|---|---|---|
| Web Crypto API (PBKDF2) | Storing password hashes instead of passwords | The database is in the browser, so its owner can still read or edit the data |
| iCalendar format (RFC 5545) | Exporting appointments | An exported file does not update when the plan changes later |
| Node.js test runner | Automatic tests | Tests the planner, not the screens |

## Folders

    index.html      the page
    css/            styling
    js/             planner, database, login and screens
    tests/          tests, baseline and evaluation script
    docs/           specification, architecture, results, test cases
    samples/        one example input and output
    prototype/      our first version

## Documents

[Specification](docs/SPEC.md) · [Architecture and course topics](docs/ARCHITECTURE.md) · [Results](docs/RESULTS.md) · [Test cases](docs/TEST_CASES.md) · [FLOW](FLOW.md) · [DECISIONS](DECISIONS.md) · [AI_USAGE](AI_USAGE.md) · [CONTRIBUTING](CONTRIBUTING.md) · [REFLECTION](REFLECTION.md) · [AGENTS](AGENTS.md)

The project has no environment variables or API keys, so there is no `.env.example`. All sample patients are invented.
