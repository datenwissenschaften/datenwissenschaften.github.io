Feature: Imprint privacy contact
  The managing director cannot be the company's Data Protection Officer (Art. 38(6) GDPR) and none is required,
  so the imprint names him as the contact for data protection questions instead.

  Scenario: The imprint names a privacy contact, not a Data Protection Officer
    Given the imprint content
    Then the English contact heading reads "Privacy contact"
    And the German contact heading reads "Ansprechpartner für Datenschutz"
    And neither language mentions a Data Protection Officer
