# Own booking and on-demand Jitsi: implementation plan

Replaces Calendly with an own booking service (`booking/`, Dokku app `datenwissenschaften-book` at
book.datenwissenschaften.com) and runs a self-hosted Jitsi at meet.datenwissenschaften.com only around booked calls.

## Decisions

- Slots: 30 minutes, Mon–Fri 10:00–16:00 Africa/Johannesburg, at least 24 h notice, up to 28 days ahead, 15 minutes of
  buffer around every busy event. The visitor sees them in the browser's time zone, which the picker names.
- Every event calendar of Martin's Fastmail account blocks slots (busy and all-day events; task lists are skipped).
  Bookings go into "Datenwissenschaften" (`CALDAV_CALENDAR`), which Fastmail syncs from iCloud.
- A meeting is any event in any calendar whose location carries a meet.datenwissenschaften.com link, so bookings and
  events Martin adds himself open the room alike.
- The booking is checked against all calendars again, under a lock, right before it is written.
- Invites: the service always mails the .ics (same UID as the event, SCHEDULE-AGENT=CLIENT) through `SMTP_*` from
  `SMTP_FROM` with Reply-To Martin. If the mail fails, the booking is removed again and the visitor gets a 503.
- Room: the host timer asks `POST /api/room` with whether Jitsi runs and how many participants Jicofo counts. The service
  answers `start`, `stop` or `keep`. It stops only when no meeting is within its window (10 minutes before the start to
  15 minutes after the end) and Jicofo reports zero participants.

## Done on the host (2026-12-08)

- Dokku app `datenwissenschaften-book` with its domain, Let's Encrypt certificate, `TRUSTED_PROXY_IPS` and
  `BOOK_HOST_TOKEN`; nothing deployed yet.
- Jitsi in `/opt/jitsi`, `meet.conf`, the fallback page, ufw UDP 10000 and `jitsi-on-demand.timer` (enabled; it fails
  without changing anything until the app is deployed).

## Pending

- Martin: create the Fastmail app password (CalDAV only), set `CALDAV_*` on the app (SMTP_* are set), merge the PR.
- iCloud sync lag: an event added on iCloud may not block a slot for a few minutes, and a booking reaches iCloud
  minutes later. Check once that the synced copy is not duplicated and that iCloud sends no invitation of its own.
- Martin: allow UDP 10000 inbound in the Hetzner Cloud Firewall; probes to UDP 10000 never reached the server.
- After the first deploy: book a test slot at least three weeks out, check the event and the mail, delete it again.
  Watch one tick start and stop Jitsi (`journalctl -u jitsi-on-demand`).
