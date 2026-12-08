Feature: Booking a call
  A visitor books one of the free slots. The booking lands in Martin's calendar "Datenwissenschaften" with a fresh room
  on meet.datenwissenschaften.com, organized by Martin with the visitor as attendee, and the service mails the visitor
  the invitation. That calendar is synced from iCloud, so no calendar server is trusted to send the invitation.

  Background:
    Given it is Monday "2026-12-07 10:15" in Johannesburg
    And the calendar is empty

  Scenario: A visitor books a free slot
    When "Ada Lovelace" with "ada@example.com" books "2026-12-09 10:00" with the message "Forecasting for a bakery chain"
    Then the answer is "201"
    And the booking is confirmed with a room on meet.datenwissenschaften.com
    And the calendar holds one event on "2026-12-09" from "10:00" to "10:30"
    And the event is in the calendar "Datenwissenschaften"
    And the event is organized by Martin with "ada@example.com" as attendee
    And the event names "Ada Lovelace", "ada@example.com", "Forecasting for a bakery chain" and the room
    And the slot "2026-12-09 10:00" is no longer offered

  Scenario: A German visitor gets the invitation in German
    When "Grete Weiß" with "grete@example.de" books "2026-12-09 10:00" in German
    Then the answer is "201"
    And the event's title is "Erstgespräch: Grete Weiß und Dr. Martin Franke"

  Scenario: Two visitors cannot book the same slot
    Given "Ada Lovelace" with "ada@example.com" booked "2026-12-09 10:00"
    When "Grace Hopper" with "grace@example.com" books "2026-12-09 10:00"
    Then the answer is "409"
    And the calendar holds one event on "2026-12-09" from "10:00" to "10:30"

  Scenario: A slot that filled up in the calendar after it was shown is refused
    Given a visitor saw the slot "2026-12-09 10:00"
    And an event on "2026-12-09" from "10:30" to "11:00"
    When "Ada Lovelace" with "ada@example.com" books "2026-12-09 10:00"
    Then the answer is "409"

  Scenario: A slot that filled up in another of Martin's calendars after it was shown is refused
    Given a visitor saw the slot "2026-12-09 10:00"
    And an event in the calendar "Private" on "2026-12-09" from "10:00" to "11:00"
    When "Ada Lovelace" with "ada@example.com" books "2026-12-09 10:00"
    Then the answer is "409"
    And the calendar holds no events

  Scenario Outline: A time that is no free slot is refused
    When "Ada Lovelace" with "ada@example.com" books "<time>"
    Then the answer is "409"
    And the calendar holds no events

    Examples:
      | time             |
      | 2026-12-09 10:10 |
      | 2026-12-12 10:00 |
      | 2026-12-08 10:00 |
      | 2027-01-05 10:00 |
      | 2026-12-09 16:00 |
      | 2026-12-16 10:00 |

  Scenario Outline: Invalid details are refused
    When a visitor books "2026-12-09 10:00" with <field> set to "<value>"
    Then the answer is "422"
    And the calendar holds no events

    Examples:
      | field   | value                 |
      | name    |                       |
      | name    | Ada\nBCC: x@example.com |
      | email   | not-an-address        |
      | message | <1001 characters>     |
      | locale  | fr                    |

  Scenario: A filled-in honeypot books nothing
    When a bot fills in the hidden website field and books "2026-12-09 10:00"
    Then the answer is "400"
    And the calendar holds no events

  Scenario: One address may try to book three times an hour
    Given "Ada Lovelace" with "ada@example.com" booked "2026-12-09 10:00"
    And "Ada Lovelace" with "ada@example.com" booked "2026-12-09 11:00"
    And "Ada Lovelace" with "ada@example.com" booked "2026-12-09 12:00"
    When "Ada Lovelace" with "ada@example.com" books "2026-12-09 13:00"
    Then the answer is "429"

  Scenario: Martin books a slot for himself
    When Martin books "2026-12-09 10:00" with his own address
    Then the answer is "201"
    And the event is organized by Martin without attendees
    And the event is a meeting that opens the room
    And no mail is sent

  Scenario: The booker gets the invitation by mail
    When "Ada Lovelace" with "ada@example.com" books "2026-12-09 10:00"
    Then the answer is "201"
    And the event tells the calendar server not to send the invitation itself
    And "ada@example.com" gets a mail with the invitation and the room
    And the mail comes from the service's sender with replies going to Martin
    And the mailed invitation has the UID of the calendar event

  Scenario: A booking whose invitation cannot be mailed is undone
    Given the mail server refuses mail
    When "Ada Lovelace" with "ada@example.com" books "2026-12-09 10:00"
    Then the answer is "503"
    And the calendar holds no events
    And the slot "2026-12-09 10:00" is offered again

  Scenario: Only the website may book from a browser
    When a page on "https://example.com" asks whether it may book
    Then the browser is not allowed to
    When a page on "https://www.datenwissenschaften.com" asks whether it may book
    Then the browser is allowed to
