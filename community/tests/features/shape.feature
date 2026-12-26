Feature: The server matches the layout
  The bot makes the Discord server match community/layout.toml: roles, categories and channels in order with their
  permissions, the Community features, the welcome post, the AutoMod rules and the pings new members pick. It adopts
  existing channels by id or former name, so they keep their messages. Of what the layout does not name it deletes
  only empty categories and voice channels whose names the layout lists as leftovers, never a text channel.

  Background:
    Given the server as it was before the community

  Scenario: The server gets the layout
    When the bot shapes the server
    Then the channel list reads
      | category       | channels                                                               |
      | 🏁 START HERE  | 👋・welcome, 🔔・announcements                                          |
      | 💬 COMMUNITY   | 💬・general, 🚀・showcase                                               |
      | 🧰 OPEN SOURCE | ❓・help, 💡・ideas, 🐞・bug-reports                                     |
      | 🔊 VOICE       | 🔊・General                                                             |
      | 🛠️ STAFF       | 👋・joins-leaves, 🎓・staff-chat, 📛・moderation-logs, 🚨・security-alerts |
    And the roles "Team", "Client" and "Article pings" exist

  Scenario: Existing channels keep their messages
    When the bot shapes the server
    Then the old #news is "🔔・announcements", an announcement channel
    And the old #general is "💬・general", open to members, and still holds its messages
    And the old voice channel "Meeting" is "🔊・General"

  Scenario: Shaping again changes nothing
    Given the bot shaped the server
    When the bot shapes the server
    Then nothing was written

  Scenario: Only the listed leftovers go, and never a text channel
    Given the server also has the text channel "random-stuff" in "--- GENERAL ---"
    And the server also has the text channel "--- notes ---"
    When the bot shapes the server
    Then the channels "--- STATS ---", "Users: 4", "--- ENTRANCE HALL ---" and "--- VIDEO ---" are gone
    And the channels "random-stuff", "--- notes ---" and "--- GENERAL ---" are still there
    And the report names "random-stuff" as not in the layout

  Scenario: Members read the start channels and only the team and the bot write there
    When the bot shapes the server
    Then members can read but not write in "👋・welcome" and "🔔・announcements"
    And the team and the bot can write in "🔔・announcements"
    And members can write in "💬・general"
    And members cannot see "🛠️ STAFF" or "📛・moderation-logs", but the team and the bot can
    And members and the team cannot see "🚨・security-alerts", only the owner and the bot can
    And members cannot ping everyone, add emoji or stickers, or create events, but can still read and write

  Scenario: The server is a community server
    When the bot shapes the server
    Then the server has the Community feature with "👋・welcome" as rules and "📛・moderation-logs" for updates
    And join messages go to "👋・joins-leaves"
    And members need a verified email and notifications are mentions only

  Scenario: The welcome post links the channels and is edited in place
    Given the bot shaped the server
    And the layout's rules card says "1. Be excellent to each other."
    When the bot shapes the server
    Then "👋・welcome" holds one post by the bot, its rules card saying "1. Be excellent to each other."
    And its "🧭 Where to go" card links "🔔・announcements" and "❓・help"

  Scenario: AutoMod blocks harmful words, spam and mention spam and alerts the team
    When the bot shapes the server
    Then AutoMod blocks harmful words, spam and mention spam
    And every AutoMod rule alerts "📛・moderation-logs"

  Scenario: Discord's own AutoMod rule is kept, since bots cannot change it
    Given Discord's own AutoMod rule against mention spam
    When the bot shapes the server
    Then AutoMod blocks harmful words, spam and mention spam
    And Discord's mention spam rule is unchanged
    And the report says "kept AutoMod rule Block Mention Spam (not made by the bot)"

  Scenario: New members pick article pings
    When the bot shapes the server
    Then onboarding offers only "📰 New articles" with "Article pings"
    And onboarding starts members in every public text channel
