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
