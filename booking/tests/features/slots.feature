Feature: Free slots
  Visitors see the 30-minute slots in which Martin is free: Monday to Friday from 10:00 to 16:00 in Johannesburg,
  except on South African and German public holidays, at least 24 hours ahead, at most four weeks ahead, and 15 minutes
  away from anything else in any of his calendars.

  Background:
    Given it is Monday "2026-12-07 10:15" in Johannesburg

  Scenario: A free working day offers twelve half-hour slots
    Given the calendar is empty
    When a visitor asks for the free slots
    Then the slots on "2026-12-09" start at "10:00 10:30 11:00 11:30 12:00 12:30 13:00 13:30 14:00 14:30 15:00 15:30"
    And the answer names the time zone "Africa/Johannesburg" and 30-minute slots

  Scenario: A slot needs 24 hours of notice
    Given the calendar is empty
    When a visitor asks for the free slots
    Then the first slot starts at "2026-12-08 10:30"

  Scenario: Weekends offer no slots
    Given the calendar is empty
    When a visitor asks for the free slots
    Then there are no slots on "2026-12-12"
    And there are no slots on "2026-12-13"

  Scenario: South African public holidays offer no slots
    Given the calendar is empty
    When a visitor asks for the free slots
    Then there are no slots on "2026-12-16"

  Scenario: German public holidays offer no slots
    Given it is Monday "2027-05-03 10:15" in Johannesburg
    And the calendar is empty
    When a visitor asks for the free slots
    Then there are no slots on "2027-05-06"
    And the slots on "2027-05-07" start at "10:00 10:30 11:00 11:30 12:00 12:30 13:00 13:30 14:00 14:30 15:00 15:30"

  Scenario: Christmas and New Year offer no slots
    Given the calendar is empty
    When a visitor asks for the free slots
    Then there are no slots on "2026-12-25"
    And there are no slots on "2027-01-01"

  Scenario: Slots end four weeks ahead
    Given the calendar is empty
    When a visitor asks for the free slots
    Then the last slot starts at "2027-01-04 10:00"

  Scenario: A busy event blocks the slots within 15 minutes of it
    Given an event on "2026-12-09" from "11:00" to "12:00"
    When a visitor asks for the free slots
    Then the slots on "2026-12-09" start at "10:00 12:30 13:00 13:30 14:00 14:30 15:00 15:30"

  Scenario: An event in any of Martin's calendars blocks the slots near it
    Given an event in the calendar "Private" on "2026-12-09" from "11:00" to "12:00"
    When a visitor asks for the free slots
    Then the slots on "2026-12-09" start at "10:00 12:30 13:00 13:30 14:00 14:30 15:00 15:30"

  Scenario: A calendar for tasks only is not read
    Given a calendar "Tasks" that holds tasks only
    When a visitor asks for the free slots
    Then the answer is "200"
    And no events were searched in the calendar "Tasks"

  Scenario: Events marked as free or cancelled do not block
    Given a free event on "2026-12-09" from "10:00" to "16:00"
    And a cancelled event on "2026-12-10" from "10:00" to "16:00"
    When a visitor asks for the free slots
    Then the slots on "2026-12-09" start at "10:00 10:30 11:00 11:30 12:00 12:30 13:00 13:30 14:00 14:30 15:00 15:30"
    And the slots on "2026-12-10" start at "10:00 10:30 11:00 11:30 12:00 12:30 13:00 13:30 14:00 14:30 15:00 15:30"

  Scenario: An all-day event blocks the whole day
    Given an all-day event on "2026-12-09"
    When a visitor asks for the free slots
    Then there are no slots on "2026-12-09"

  Scenario: The calendar cannot be reached
    Given the calendar cannot be reached
    When a visitor asks for the free slots
    Then the answer is "503"
