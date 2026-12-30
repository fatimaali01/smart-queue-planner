// Calendar export in the iCalendar (.ics) format, RFC 5545.
// The file opens in Google Calendar, Apple Calendar and Outlook.

function icsText(text) {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

// date is "2026-12-31", minutes is the time after midnight
function icsTime(date, minutes) {
  const time = String(Math.floor(minutes / 60)).padStart(2, "0") + String(minutes % 60).padStart(2, "0");
  return date.replace(/-/g, "") + "T" + time + "00";
}

// events: [{ id, date, start, minutes, title, place }]
function makeCalendar(events) {
  const now = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Smart Queue//Student Project//EN"];
  for (const e of events) {
    lines.push("BEGIN:VEVENT",
      `UID:request-${e.id}@smartqueue.local`,
      `DTSTAMP:${now}`,
      `DTSTART:${icsTime(e.date, e.start)}`,
      `DTEND:${icsTime(e.date, e.start + e.minutes)}`,
      `SUMMARY:${icsText(e.title)}`,
      `LOCATION:${icsText(e.place)}`,
      "END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n"; // the standard asks for CRLF
}
