Feature: News in the announcements channel
  Every 15 minutes the bot reads the blog's feed and the release feeds of the open-source repositories. It posts each
  entry of the last two days whose link is not yet among the channel's last 100 messages, oldest first, pings the
  entry's role and publishes the post to the servers that follow the channel. Discord's own history is its memory.

  Background:
    Given the bot shaped the server
    And it is "2026-12-23 12:00" UTC

  Scenario: A new article is posted, pings article pings and is published
    Given the blog has the article "Null results that finish" from "2026-12-22 09:00"
    When the bot checks the news
    Then "🔔・announcements" holds the post "📰 Null results that finish" linking the article
    And the post pings "Article pings" and nobody else
    And the post is published to followers

  Scenario: An entry already posted is not posted again
    Given the blog has the article "Null results that finish" from "2026-12-22 09:00"
    And the bot checked the news
    When the bot checks the news
    Then "🔔・announcements" holds 1 post

  Scenario: Old entries are skipped, so a new feed does not post its history
    Given the blog has the article "Last month" from "2026-11-20 09:00"
    And repo-steward has the release "v0.9.0" from "2026-12-20 09:00"
    When the bot checks the news
    Then "🔔・announcements" holds 0 posts

  Scenario: Entries from all feeds go out oldest first
    Given repo-steward has the release "v0.10.0" from "2026-12-23 08:00"
    And the blog has the article "Null results that finish" from "2026-12-22 09:00"
    When the bot checks the news
    Then the posts read "📰 Null results that finish", "📦 repo-steward v0.10.0" in that order
    And the release post pings "Release pings" and sums up its notes

  Scenario: Pre-releases are not announced
    Given repo-steward has the release "v0.11.0-rc.1" from "2026-12-23 08:00"
    And repo-steward has the release "v3.2.1-dev.8" from "2026-12-23 09:00"
    When the bot checks the news
    Then "🔔・announcements" holds 0 posts

  Scenario: A release whose title names the project does not name it twice
    Given repo-steward has the release "repo-steward 0.10.1" from "2026-12-23 08:00"
    When the bot checks the news
    Then the only post reads "📦 repo-steward 0.10.1"

  Scenario: Discord's crosspost limit holds back no post
    Given Discord limits crossposts
    And repo-steward has the release "v0.10.0" from "2026-12-23 08:00"
    And the blog has the article "Null results that finish" from "2026-12-22 09:00"
    When the bot checks the news
    Then "🔔・announcements" holds 2 posts
    And the bot did not wait for Discord

  Scenario: The writer words the announcement from the full notes
    Given the writer turns every entry into "Merges green pull requests on its own now."
    And repo-steward has the release "v0.10.0" from "2026-12-23 08:00"
    When the bot checks the news
    Then the post says "Merges green pull requests on its own now."
    And the writer read the release's full notes

  Scenario: Notes with nothing to say give a post with only the linked title
    Given the writer finds nothing to say
    And repo-steward has the release "v0.10.0" from "2026-12-23 08:00"
    When the bot checks the news
    Then the only post reads "📦 repo-steward v0.10.0"
    And the post has no text

  Scenario: A writer that fails leaves the plain summary
    Given the writer fails
    And repo-steward has the release "v0.10.0" from "2026-12-23 08:00"
    When the bot checks the news
    Then the post says "What's new Merges green pull requests."

  Scenario: A feed that fails does not stop the others
    Given the blog's feed fails
    And repo-steward has the release "v0.10.0" from "2026-12-23 08:00"
    When the bot checks the news
    Then "🔔・announcements" holds 1 post
    And the news report names the blog's feed as failed
