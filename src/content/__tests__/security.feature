Feature: Security and trust page
  Clients and auditors read how the company handles their data, in English and German,
  without learning anything about the internal systems.

  Scenario: The page states the ISMS status without claiming a certification
    Given the security page content
    Then the English status reads "ISO/IEC 27001:2022 and ISO/IEC 27701 – in preparation"
    And the German status reads "ISO/IEC 27001:2022 und ISO/IEC 27701 – in Vorbereitung"
    And neither language claims a certification

  Scenario: The page reveals no internal details
    Given the security page content
    Then it names no IP address and no host name
    And it mentions neither South Africa nor POPIA

  Scenario: The page has an address in both languages
    Given the site pages
    Then the security page lives at "/en/security" and "/de/sicherheit"

  Scenario: security.txt follows RFC 9116
    Given the published security.txt
    Then its Contact is the company email
    And it expires in the future but within a year
    And its Canonical is "https://www.datenwissenschaften.com/.well-known/security.txt"
    And it mentions neither South Africa nor POPIA
