# Dr. Franke Datenwissenschaften

Multi-page consultancy website in English and German, built with Vue 3, TypeScript,
Vue Router and Vite, and prerendered to static HTML with vite-ssg.

## Development

```bash
npm install
npm run dev
```

## Quality checks

```bash
npm run lint
npm test
npm run build
npm run check:seo
```

## Structure

- `src/i18n.ts` defines the canonical English (`/en`) and German (`/de`) routes and their language alternates.
- `src/content/*.ts`: page copy as `{ en, de }`; the German object is typed against the English one.
- `src/seo.ts` renders page metadata, Open Graph tags and the organization, person and service schema.
  Pages with collections render their own JSON-LD alongside it.
- `vite.config.ts` prerenders the pages and localized 404s. It generates `sitemap.xml`,
  `robots.txt` and the nginx path map from the site configuration.

## Admin

`/en/admin` shows the owner every server with its Dokku apps, databases, system services, timers and cron jobs,
flagging stale reports and failed jobs, the Uptime Kuma status and uptime over a day and 30 days next to each app's
domains with a summary per server, Kuma's other checks, and the outside services with their status, refreshed every minute. The page holds no
data: it reads `/admin/api/inventory`, which the Dokku proxy forwards to the RetroSpeedLab API. The proxy snippet in the
retro-speedlab-suite (`deploy/lake/gate/apps/datenwissenschaften.conf`) puts the page and its API behind the owner's
Discord sign-in, and the API checks the session again. The page is noindex and is not in the sitemap or the navigation.

## Blog

`/blog` is an English engineering blog. A post is `src/content/blog/<slug>.md` with front matter (`title`,
`description`, `date` as YYYY-MM-DD, `tags`, `cover`, `coverAlt`) and its images in `public/blog/<slug>/`, referenced
as `/blog/<slug>/<file>`. Headings start at `##`, since the title is the page's H1. The build renders the Markdown
(raw HTML off), prerenders the index and every post with `BlogPosting` JSON-LD, adds them to the sitemap and writes
`/blog/rss.xml`. Without a post there is no blog page, nav link or feed. Approved articles arrive as commits from the
RetroSpeedLab backend once the owner approves them.

## SEO audits

`npm run check:seo` checks the built HTML in CI, including sitemap coverage, reciprocal
language links, page metadata, JSON-LD, internal links and 404 indexing directives.
`public/llms.txt` is a short bilingual reference with links to project evidence and common
questions. Both search and training crawlers are allowed by the existing robots policy.

After deployment, check the live sitemap and URL inspection reports in Google Search Console
and Bing Webmaster Tools. Search Console also reports Core Web Vitals once field data is
available. [Google Search Console documentation](https://developers.google.com/search/docs/monitor-debug/search-console-start) ·
[Bing sitemap documentation](https://www.bing.com/webmasters/help/sitemaps-3b5cf6ed)

The [claude-seo](https://github.com/AgriciDaniel/claude-seo) plugin for Claude Code can also
audit the live site.

```text
/plugin marketplace add AgriciDaniel/claude-seo
/plugin install claude-seo@agricidaniel-claude-seo
/seo setup                                          # once: isolated Python runtime + Chromium
/seo audit https://www.datenwissenschaften.com      # full audit with a 0–100 health score
```

Narrower commands such as `/seo technical`, `/seo content`, `/seo schema`, `/seo geo` and
`/seo page <url>` cover single areas. After a deploy, `/seo drift baseline <url>` records the
current state and `/seo drift compare <url>` reports regressions against it.

## Ask me anything

`chat/` is the service behind the site's chat window, the Dokku app `datenwissenschaften-ask` at
ask.datenwissenschaften.com. It answers questions about the services and the open source from the site's own pages
with [agentic-data-analyst](https://pypi.org/project/agentic-data-analyst/) in docs-only mode, in the language of the
question, and cites the pages it used. Its image builds the site and indexes the English and German pages (DuckDB full-text
search). An ALTCHA proof of work, rate limits per visitor and network, a burst cap and a daily budget guard every question.

```bash
cd chat
uv run --locked ruff check && uv run --locked ruff format --check && uv run --locked pyright && uv run --locked pytest -q
```

It needs `ASK_ANTHROPIC_API_KEY`, `ASK_ALTCHA_KEY` and `TRUSTED_PROXY_IPS` (the reverse proxy's addresses) in its
environment; everything else is a constant in `chat/src/ask/`.

## Booking a call

`booking/` is the service behind the slot picker on the contact page, the Dokku app `datenwissenschaften-book` at
book.datenwissenschaften.com. It offers 30-minute calls Monday to Friday from 10:00 to 16:00 Martin's time, except on
local and nationwide German public holidays, at least
24 hours and at most four weeks ahead, 15 minutes away from any busy or all-day event in any of Martin's Fastmail
calendars, which it reads over CalDAV (task lists are skipped). A booking is checked against all calendars again right
before it is written into the calendar "Datenwissenschaften", with its own room on meet.datenwissenschaften.com,
organized by Martin with the booker as attendee. The service mails the booker the invitation (.ics with the event's UID)
from `SMTP_FROM`, with replies going to Martin; if that mail fails, the booking is taken out again. The behavior is
specified in `booking/tests/features/`; rate limits per visitor and per day and a honeypot field guard the form.

"Datenwissenschaften" is synced into Fastmail from iCloud every few minutes, so an event added on iCloud can take that
long to block a slot, and a booking takes that long to show up on Apple devices.

```bash
cd booking
make check   # ruff, ruff format, pyright, pytest (Gherkin scenarios with pytest-bdd, CalDAV against Radicale)
```

Its environment: `CALDAV_URL` (`https://caldav.fastmail.com/dav/`), `CALDAV_USER` and `CALDAV_PASSWORD` (a Fastmail app
password with CalDAV access); `SMTP_HOST`, `SMTP_PORT`, `SMTP_USE_TLS` (STARTTLS), `SMTP_USER`, `SMTP_PASSWORD` and
`SMTP_FROM`, as in Martin's other apps; `BOOK_HOST_TOKEN` and `TRUSTED_PROXY_IPS`. `CALDAV_CALENDAR` names another
bookings calendar and `BOOK_ORGANIZER` another of Martin's addresses as organizer.

## Meeting room

`meet/` holds the host side of the own Jitsi Meet at meet.datenwissenschaften.com: the release's `docker-compose.yml`
(docker-jitsi-meet stable-11509-2) runs in `/opt/jitsi` with `jitsi.env` as its `.env` (internal passwords from the
release's `gen-passwords.sh`) and `docker-compose.override.yml`, which caps each container's memory. Only Martin's
account opens a room (secure domain); guests join without an account once he is in. The host's nginx serves it with
`meet.conf` and the wildcard certificate, and shows `closed.html` while Jitsi is down.

`jitsi-on-demand.timer` runs `jitsi-on-demand.sh` every two minutes. It reports to `POST /api/room` of the booking service
whether Jitsi runs and how many participants Jicofo counts (`127.0.0.1:18888/stats`), and starts or stops Jitsi as the
answer says: it starts 10 minutes before any event in the calendar whose location is a room on meet.datenwissenschaften.com,
and stops once no such event is within 10 minutes before its start to 15 minutes after its end and no one is in a room.
For an ad-hoc call, book a slot or add an event with a meet.datenwissenschaften.com link to the calendar. Martin's login
is in `/etc/jitsi-on-demand/martin-login` on the host, readable by root only.

## Discord community

`community/` is the Datenwissenschaften Discord's bot, the Dokku app `datenwissenschaften-community` (no domain; its
proxy is off). `community/layout.toml` is the server as it should be: roles, categories and channels with their
permissions, the welcome post, the pings members pick in Channels & Roles, and the news feeds. On every start the bot
makes the server match it, so a merged layout change is live after the deploy; running it again changes nothing. It
adopts existing channels by `id` or former name (`was`), so they keep their messages, and of what the layout does not
name it deletes only empty categories and voice channels matching `server.remove`, never a text channel. It also
turns on the Community features, AutoMod (harmful words, spam, mention spam, alerts in #moderation-logs) and onboarding,
and takes pinging everyone, creating emoji or stickers and creating events away from @everyone.

Every 15 minutes it posts new blog articles and releases of the open-source repositories to #announcements, in a few
sentences Claude Haiku writes from the full notes (the feed's plain summary without `ANTHROPIC_API_KEY` or when Haiku
fails), pings Article pings for a new article (releases ping nobody; members found that noisy) and publishes the post to following servers. An entry counts as new when it is at most two days old
and its link is not among the channel's last 100 messages. `GET /status` (inside the container) shows what the last
start changed and what the last news check posted or failed on.

The bot is the Discord application "Datenwissenschaften Community" and needs `DISCORD_TOKEN` and `DISCORD_GUILD`. It
holds a gateway session without intents only to show as online.
It joins as Administrator (Martin's choice), so its token, which lives only in the app's config on the server, is the
key to the whole server. `make check` in `community/` runs the linter, formatter, types and the scenarios against an
in-memory Discord.

## Deployment

Pushes to `main` build in GitHub Actions and deploy to the Dokku app `datenwissenschaften`.
The checks run on GitHub's runners. The five deploy jobs (`datenwissenschaften`, `-docs`, `-ask`, `-book`,
`-community`) run on kamado's self-hosted runner (`runs-on: [self-hosted, kamado]`), because mado's SSH is reachable
only over WireGuard: `scripts/dokku-push.sh <app>` pushes the commit to `dokku@10.100.0.1` with the Dokku key
`github-actions-website` (secret `DOKKU_SSH_PRIVATE_KEY`) and mado's pinned host key, never a key scan. The repo is
public, so the deploy jobs run only on a push to `main`, never for a pull request: keep their
`if: github.event_name == 'push' && github.ref == 'refs/heads/main'`, and keep pull-request jobs on `ubuntu-latest`.
kamado runs them in a throwaway container that reaches only the internet, its LAN caches and mado's SSH
(Infrastructure `kamado-runner/README.md`, "Job network" and "Public repos").
Dokku builds the `Dockerfile`, which serves `dist/` with nginx and loads the generated map
from the nginx configuration directory. Canonical pages return 200. Known duplicate and legacy
URLs redirect permanently, and missing pages return a localized 404. The root chooses the
language from the visitor's cookie or browser preference. `scripts/csp-hash.mjs` adds the
hash of the inline theme script to the CSP.
