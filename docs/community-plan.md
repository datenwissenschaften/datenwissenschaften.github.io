# Discord community: plan

The Datenwissenschaften Discord becomes the public community around the consultancy and its open source. How the bot
works is in the README ("Discord community"); this file keeps the decisions and the open steps.

## Decisions (interview 2026-12-23)

- Audience: a public community. Clients get private channels on request (role Client).
- The old bots go: Statbot (and its "Users" counter channel), IFTTT, Zapier and MEE6.
- English only. The style follows the RetroSpeedLab server: emoji + capitals for categories, `emoji・name` for
  channels, one card post in 👋・welcome (Welcome, Where to go, Rules, Links), ping roles picked in Channels & Roles.
- The bot shapes the server and posts news: blog articles and releases of the open-source repositories go to
  🔔・announcements and ping only members who picked Article or Release pings. RetroSpeedLab's releases stay on its
  own server.
- Kanso asks for an API service, not a CLI: the bot is a small FastAPI service that shapes on start (a failing layout
  fails the deploy) and checks the news every 15 minutes, with `/health` and `/status`.
- The old messages are deleted first (Martin: "cleanup the server of old messages"), after he confirmed the list. Then
  the old private #general becomes the public 💬・general.

## Layout

| Category       | Channels                                                                                     |
| -------------- | -------------------------------------------------------------------------------------------- |
| 🏁 START HERE  | 👋・welcome (rules, read-only), 🔔・announcements (announcement, read-only, ex #news)          |
| 💬 COMMUNITY   | 💬・general (ex private #general), 🚀・showcase                                                |
| 🧰 OPEN SOURCE | ❓・help, 💡・ideas, 🐞・bug-reports                                                           |
| 🔊 VOICE       | 🔊・General (ex Meeting)                                                                      |
| 🛠️ STAFF       | 👋・joins-leaves, 🎓・staff-chat (ex #bot-commands), 📛・moderation-logs (updates, AutoMod)     |

## Open steps

1. Martin confirms deleting the 13 old messages (11 link posts of his in #general, June to November 2026, and the two
   "bot was added" notices in #news); then they are deleted.
2. The Discord application "Datenwissenschaften" with its bot; Martin sets the token on the Dokku app
   (`config:set --no-restart datenwissenschaften-community DISCORD_TOKEN=…`) and adds the bot to the server with the
   permissions in the README (permission number 378225773616). Done on mado: the app exists without proxy or domain,
   with `DISCORD_GUILD`.
3. Merge and deploy; check the server and `/status`; drag the bot's role above Team and Client if Discord put it below.
4. Remove Statbot, IFTTT, Zapier and MEE6 from the server.
