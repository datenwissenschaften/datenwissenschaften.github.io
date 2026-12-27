Feature: Admin dashboard data
  Every figure on the admin pages comes from one mapping, written for a busy reader: plain labels, one unit per
  column, local times and a summary that says what matters first.

  Scenario: All healthy reads as one calm line
    Given a healthy estate with 9 apps and fresh evidence
    When the overview summary is written
    Then it reads "All 9 apps running. Evidence fresh."

  Scenario: One problem comes first
    Given a healthy estate with 9 apps and fresh evidence
    And the timer "certbot.timer" on "alpha" failed at "2026-12-26T02:00:00Z"
    When the overview summary is written
    Then it reads "1 issue: alpha · Certificate renewal failed at 26 Dec, 03:00. All 9 apps running. Evidence fresh."

  Scenario: Several problems are counted and the first two named
    Given a healthy estate with 9 apps and fresh evidence
    And the timer "certbot.timer" on "alpha" failed at "2026-12-26T02:00:00Z"
    And the app "sitari-app" on "alpha" is stopped
    And the check "api.example.com" is down
    And "greenbone" evidence is 31 days old
    And "bravo" has 15 updates pending, none for security
    When the overview summary is written
    Then it starts with "3 issues: "
    And it names "alpha · Certificate renewal failed at 26 Dec, 03:00" and "sitari-app stopped" and "and 1 more"
    And it reads on "8 of 9 apps running. Evidence fresh except greenbone (31 days). 15 updates pending on bravo."

  Scenario: Pending security updates and a needed reboot are issues
    Given a healthy estate with 9 apps and fresh evidence
    And "kamado" has 15 security updates pending
    And "mado" needs a reboot
    When the overview summary is written
    Then it starts with "2 issues: kamado: 15 security updates pending; mado needs a reboot."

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

  Scenario: A Wazuh rule names its hosts, the three busiest and how many more
    Then the rule hosts "zenbook=353, mado=12" read "zenbook 353, mado 12"
    And the rule hosts "a=5, b=4, c=3, d=2, e=1" read "a 5, b 4, c 3 +2"
    And no rule hosts read "–"

  Scenario: Times are local, ages are short, sizes have one decimal
    Then "2026-12-26T02:00:00Z" reads "26 Dec, 03:00" in Berlin
    And "2026-12-26T07:00:00Z" was "2 h ago" at "2026-12-26T09:00:00Z"
    And 3040870400 bytes read "3.0 GB"

  Scenario: Apps stopped on purpose are greyed, never issues, and not counted as running
    Given a healthy estate with 9 apps and fresh evidence
    And the apps "a7" and "a8" on "alpha" are stopped
    And "a7" and "a8" are stopped on purpose
    When the overview summary is written
    Then it reads "7 of 7 apps active, 2 stopped on purpose. Evidence fresh."
    And the "a7" row is "off"
    And "Apps running" reads "7 / 7"

  Scenario: An app stopped by accident is still an issue next to ones stopped on purpose
    Given a healthy estate with 9 apps and fresh evidence
    And the apps "a7" and "a8" on "alpha" are stopped
    And "a8" is stopped on purpose
    When the overview summary is written
    Then it reads "1 issue: a7 stopped. 7 of 8 apps active, 1 stopped on purpose. Evidence fresh."

  Scenario: Critical findings give a warning that names where they are
    Given a healthy estate with 9 apps and fresh evidence
    And the scans found 202 critical and 4799 high findings, the critical ones in 12 images and 2 hosts
    And the most affected targets are "image-a:1, host-b, image-c:2, image-d:3"
    When the servers summary is written
    Then it reads "202 critical findings in 12 images and 2 hosts; most in image-a:1, host-b and image-c:2. No host statistics yet."
    And the servers status is "1 warning" and "warn"
    And "Critical findings" reads "202" and is "warn"
    And "High findings" reads "4,799" and is "warn"

  Scenario Outline: High findings warn above the threshold
    Given a healthy estate with 9 apps and fresh evidence
    And the scans found 0 critical and <high> high findings, the high ones in <high> images
    When the servers summary is written
    Then the servers status is "<label>" and "<status>"

    Examples:
      | high | label     | status |
      | 0    | OK        | ok     |
      | 1    | OK        | ok     |
      | 2    | 1 warning | warn   |

  Scenario: Wazuh alerts read by level and agent, and an agent that is not active is an issue
    Given a healthy estate with 9 apps and fresh evidence
    And Wazuh counted 1 alert at level 12 and 2 at level 7 in 24 hours, all from "laptop"
    And the Wazuh agent "laptop" is "disconnected"
    When the servers summary is written
    Then it starts with "1 issue: Wazuh agent laptop disconnected."
    And the Wazuh line reads "3 alerts at level 7 and above in 24 h: 1 at level 12, 2 at level 7. By agent: laptop 3."
    And "Wazuh alerts (24 h)" reads "3"

  Scenario: The ISO summary shows only certification scope C, never server findings or other agents
    Given a healthy estate with 9 apps and fresh evidence
    And the scans found 202 critical and 4799 high findings, the critical ones in 12 images and 2 hosts
    And the Wazuh agent "mado" is "disconnected"
    When the company summary is written
    Then it reads "Evidence fresh. ISMS tooling OK. Next ISMS deadline: Internal audit in 78 days."
    And the company attention lists "MacBook Air not enrolled in Wazuh; Vaultwarden's image not scanned"
    And "Critical in scope" reads "0" and is "ok"

  Scenario: Vaultwarden, its host and the PC are ISO issues
    Given a healthy estate with 9 apps and fresh evidence
    And Vaultwarden's backup is 3 days old and its host "mado" has 2 security updates pending
    And the Wazuh agent of "Martin's PC" is "disconnected"
    When the company summary is written
    Then it reads "2 issues: Wazuh agent zenbook (Martin's PC) disconnected; mado, Vaultwarden's host: 2 security updates pending. Evidence fresh except backup-vaultwarden (3 days). ISMS tooling OK. Next ISMS deadline: Internal audit in 78 days."

  Scenario: ISMS tooling is one line
    Given a healthy estate with 9 apps and fresh evidence
    And ISMS tooling has the problem "ISMS not answering"
    When the company summary is written
    Then it starts with "1 issue: ISMS tooling not OK: ISMS not answering."
