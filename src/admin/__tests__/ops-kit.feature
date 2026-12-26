Feature: Building blocks of the admin dashboard
  A dense, calm ops view: sortable tables where problems come first, keyboard tabs, and one status strip.

  Scenario: Problems sort before healthy rows by default
    Given rows "alpha" ok, "bravo" failed, "charlie" unknown, "delta" off and "echo" warn
    When they are sorted by status
    Then the order is "bravo, echo, charlie, alpha, delta"

  Scenario: Numbers sort numerically and missing values go last either way
    Given rows with CPU 12.5, 3, none and 100
    When they are sorted by CPU ascending
    Then the CPU order is "3, 12.5, 100, none"
    When they are sorted by CPU descending
    Then the CPU order is "100, 12.5, 3, none"

  Scenario: Text sorts by natural order, ignoring case
    Given rows named "app10", "App2" and "app1"
    When they are sorted by name ascending
    Then the name order is "app1, App2, app10"

  Scenario: Clicking a header sorts by it, clicking again reverses it
    Given the table is sorted by "status" ascending
    When the "cpu" header is chosen
    Then the table is sorted by "cpu" descending
    When the "cpu" header is chosen again
    Then the table is sorted by "cpu" ascending

  Scenario Outline: Tabs follow the arrow, Home and End keys and wrap around
    Given tab <from> of 4 has focus
    When the <key> key is pressed
    Then tab <to> has focus

    Examples:
      | from | key        | to |
      | 0    | ArrowRight | 1  |
      | 3    | ArrowRight | 0  |
      | 0    | ArrowLeft  | 3  |
      | 2    | Home       | 0  |
      | 1    | End        | 3  |

  Scenario: A link to a section opens its tab
    Given the tabs "overview, apps, jobs"
    Then the address "#jobs" opens tab 2
    And the address "#unknown" opens tab 0

  Scenario: The status strip is OK without issues
    Given no attention items
    Then the strip says "OK" and is "ok"

  Scenario: The status strip counts the issues
    Given 1 attention item
    Then the strip says "1 issue" and is "failed"
    Given 3 attention items
    Then the strip says "3 issues" and is "failed"

  Scenario: The status strip counts warnings apart from issues
    Given 2 warnings
    Then the strip says "2 warnings" and is "warn"
    Given 1 attention item and 1 warning
    Then the strip says "1 issue, 1 warning" and is "failed"
