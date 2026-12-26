import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber'
import { expect } from 'vitest'
import imprint from '../imprint'

const feature = await loadFeature('src/content/__tests__/imprint.feature')

const DPO = /data protection officer|\bDPO\b|datenschutzbeauftragte/i

describeFeature(feature, ({ Scenario }) => {
  Scenario('The imprint names a privacy contact, not a Data Protection Officer', ({ Given, Then, And }) => {
    let text = ''
    Given('the imprint content', () => {
      text = JSON.stringify(imprint)
    })
    Then('the English contact heading reads "Privacy contact"', () => {
      expect(imprint.en.rights.contact.title).toBe('Privacy contact')
    })
    And('the German contact heading reads "Ansprechpartner für Datenschutz"', () => {
      expect(imprint.de.rights.contact.title).toBe('Ansprechpartner für Datenschutz')
    })
    And('neither language mentions a Data Protection Officer', () => {
      expect(text).not.toMatch(DPO)
    })
  })
})
