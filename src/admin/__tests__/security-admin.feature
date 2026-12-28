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

  Scenario: Critical and high findings split into those with a fix and those without one yet
    Given a target with 5 critical and 1 high, 3 critical and 1 high of them with a fix
    And a target with 0 critical and 3 high, none of them with a fix
    Then the split is 4 with a fix and 5 without a fix yet
    And the split reads "4 with a fix, 5 without a fix yet"

  Scenario: The split is unknown unless every target says which findings have a fix
    Given a target with 5 critical and 1 high, 3 critical and 1 high of them with a fix
    And a host with 1 critical and 0 high that says nothing about fixes
    Then the split is unknown

  Scenario: Targets uploaded before the split still load, with the split unknown
    Given the admin API answers with an overview
    When the admin area loads the security overview
    Then "proxy:1.27", uploaded without fix data, has an unknown split
    And "base-image:1.0" has 57 with a fix and 10 without a fix yet
