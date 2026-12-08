Feature: The meeting room runs only around meetings
  Jitsi runs from 10 minutes before a meeting until 15 minutes after it, and beyond that only while someone is still
  in a room. A meeting is any calendar event whose location is a room on meet.datenwissenschaften.com. The host's
  timer reports whether Jitsi runs and how many participants Jicofo counts, and does what the answer says.

  Background:
    Given a meeting on "2026-12-09" from "10:00" to "10:30"

  Scenario Outline: The room follows the meeting and the people in it
    Given it is "2026-12-09 <time>" in Johannesburg
    When the host reports that Jitsi is <state> with <participants> participants
    Then the room's action is "<action>"

    Examples:
      | time  | state   | participants | action |
      | 09:49 | stopped | unknown      | keep   |
      | 09:50 | stopped | unknown      | start  |
      | 09:52 | running | 0            | keep   |
      | 10:44 | running | 0            | keep   |
      | 10:45 | running | 0            | stop   |
      | 10:45 | stopped | unknown      | keep   |
      | 11:30 | running | 2            | keep   |
      | 11:30 | running | unknown      | keep   |

  Scenario: An idle room stays up when the next meeting starts within 10 minutes
    Given a meeting on "2026-12-09" from "11:00" to "11:30"
    And it is "2026-12-09 10:50" in Johannesburg
    When the host reports that Jitsi is running with 0 participants
    Then the room's action is "keep"

  Scenario: A meeting in another of Martin's calendars starts the room
    Given a meeting in the calendar "Private" on "2026-12-10" from "15:00" to "15:30"
    And it is "2026-12-10 14:55" in Johannesburg
    When the host reports that Jitsi is stopped with unknown participants
    Then the room's action is "start"

  Scenario: An event without a room does not start Jitsi
    Given an event on "2026-12-10" from "10:00" to "10:30"
    And it is "2026-12-10 10:00" in Johannesburg
    When the host reports that Jitsi is stopped with unknown participants
    Then the room's action is "keep"

  Scenario: A booked call starts the room
    Given it is Monday "2026-12-07 10:15" in Johannesburg
    And "Ada Lovelace" with "ada@example.com" booked "2026-12-09 14:00"
    And it is "2026-12-09 13:50" in Johannesburg
    When the host reports that Jitsi is stopped with unknown participants
    Then the room's action is "start"

  Scenario: Only the host may ask
    Given it is "2026-12-09 10:00" in Johannesburg
    When someone without the host's token reports that Jitsi is stopped
    Then the answer is "401"
