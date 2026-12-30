Feature: Admin dashboard data
  Every figure on the admin pages comes from one mapping, written for a busy reader: plain labels, one unit per
  column, local times and a summary that says what matters first.

  Scenario: All healthy reads as one calm line
    Given a healthy estate with 9 apps
    When the overview summary is written
    Then it reads "All 9 apps running."

  Scenario: One problem comes first
    Given a healthy estate with 9 apps
    And the timer "certbot.timer" on "alpha" failed at "2026-12-26T02:00:00Z"
    When the overview summary is written
    Then it reads "1 issue: alpha · Certificate renewal failed at 26 Dec, 03:00. All 9 apps running."

  Scenario: Several problems are counted and the first two named
    Given a healthy estate with 9 apps
    And the timer "certbot.timer" on "alpha" failed at "2026-12-26T02:00:00Z"
    And the app "sumika-app" on "alpha" is stopped
    And the check "api.example.com" is down
    When the overview summary is written
    Then it starts with "3 issues: "
    And it names "alpha · Certificate renewal failed at 26 Dec, 03:00" and "sumika-app stopped" and "and 1 more"
    And it reads on "8 of 9 apps running."

  Scenario: CPU is shown as a share of the host
    Given the app "runner" uses 723.4 % CPU on a host with 12 cores
    Then its CPU reads "60 %" with the note "723 % of one core, 12 cores"

  Scenario: An app on two hosts is one row
    Given the app "books" runs on "alpha" with 9 MB and on "bravo" with 180 MB
    When the app rows are built
    Then there is one "books" row on "alpha, bravo" using 189.0 MB

  Scenario: Uptime shows the 30-day figure, and today only when it is below target
    Then 99.95 over 30 days and 100 today reads "100.0 %"
    And 99.12 over 30 days and 96.5 today reads "99.1 % · today 96.5 %"

  Scenario: Job names read plainly, with the raw name kept
    Then the job "apt-daily-upgrade.timer" reads "Automatic updates"
    And the job "backup-nightly.sh" reads "Backup nightly"

  Scenario: Times are local, ages are short, sizes have one decimal
    Then "2026-12-26T02:00:00Z" reads "26 Dec, 03:00" in Berlin
    And "2026-12-26T07:00:00Z" was "2 h ago" at "2026-12-26T09:00:00Z"
    And 3040870400 bytes read "3.0 GB"

  Scenario: Apps stopped on purpose are greyed, never issues, and not counted as running
    Given a healthy estate with 9 apps
    And the apps "a7" and "a8" on "alpha" are stopped
    And "a7" and "a8" are stopped on purpose
    When the overview summary is written
    Then it reads "7 of 7 apps active, 2 stopped on purpose."
    And the "a7" row is "off"
    And "Apps running" reads "7 / 7"

  Scenario: An app stopped by accident is still an issue next to ones stopped on purpose
    Given a healthy estate with 9 apps
    And the apps "a7" and "a8" on "alpha" are stopped
    And "a8" is stopped on purpose
    When the overview summary is written
    Then it reads "1 issue: a7 stopped. 7 of 8 apps active, 1 stopped on purpose."

  Scenario: Hosts come from the inventory, with their fullest disk
    Given a healthy estate with 9 apps
    And "alpha" has 4 cores and measured CPU 31, memory 48 and disks "/" 32 and "/data" 77.6 percent
    And the host "bravo" has not reported since "2026-12-26T02:00:00Z"
    When the servers summary is written
    Then it reads "1 issue: bravo offline since 26 Dec, 03:00. 1 of 2 hosts reporting."
    And the host rows read "alpha ok 31 48 77.6; bravo failed - - -"

  Scenario: A failed outside service is an issue of the company page
    Given a healthy estate with 9 apps
    And the outside services "GitHub" ok, "Dropbox" unknown and "Twitch" failed
    When the company summary is written
    Then it reads "1 issue: Twitch failed. 1 of 3 outside services OK."
    And the company issues link to "/en/admin/company#external"
