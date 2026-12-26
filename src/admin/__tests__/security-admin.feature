Feature: Security section of the admin area
  The owner sees the ISMS evidence, uptime, hosts, alerts and the log, read server-side from the evidence service.

  Scenario: The overview comes from the site's own admin API
    Given the admin API answers with an overview
    When the admin area loads the security overview
    Then it asked "/admin/api/security" on the same origin
    And it got the overview

  Scenario: A refused read says why
    Given the admin API answers 401
    When the admin area loads the security overview
    Then the error says "The security overview answered 401"

  Scenario: Evidence freshness uses the admin colours
    Then "fresh" evidence is "ok"
    And "stale" evidence is "failed"
    And "missing" evidence is "unknown"

  Scenario: The history has a column for every severity it has seen
    Given a history with "high" on one day and "critical" and "low" on another
    Then the history columns are "critical, high, low"

  Scenario: A summary is rendered without raw HTML
    Then the summary "**2 open ports** <script>alert(1)</script>" renders "<strong>2 open ports</strong>"
    And the rendered summary has no script element

  Scenario: Figures read plainly
    Then the percentage 40.25 reads "40.3%"
    And a missing percentage reads "–"
    And the counts {"high": 1, "low": 2} read "high 1 · low 2"
