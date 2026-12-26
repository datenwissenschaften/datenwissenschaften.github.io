import { readFileSync } from 'node:fs'
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber'
import { expect } from 'vitest'
import { pages } from '../../i18n'
import security from '../security'
import { EMAIL } from '../site'

const feature = await loadFeature('src/content/__tests__/security.feature')

const IP_ADDRESS = /\b(\d{1,3}\.){3}\d{1,3}\b/
const HOST_NAME = /\b[a-z0-9-]+(\.[a-z0-9-]+)*\.(com|net|org|io|lan|local|internal|ee|de)\b/i
const SOUTH_AFRICA = /south africa|südafrika|popia/i
const CERTIFIED = /certified|certificate|zertifiziert|zertifikat/i

function fields(text: string): Record<string, string> {
  const pairs = text
    .split('\n')
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => [line.slice(0, line.indexOf(':')), line.slice(line.indexOf(':') + 1).trim()])
  return Object.fromEntries(pairs)
}

describeFeature(feature, ({ Scenario }) => {
  let text = ''

  Scenario('The page states the ISMS status without claiming a certification', ({ Given, Then, And }) => {
    Given('the security page content', () => {
      text = JSON.stringify(security)
    })
    Then('the English status reads "ISO/IEC 27001:2022 and ISO/IEC 27701 – in preparation"', () => {
      expect(security.en.status.badge).toBe('ISO/IEC 27001:2022 and ISO/IEC 27701 – in preparation')
    })
    And('the German status reads "ISO/IEC 27001:2022 und ISO/IEC 27701 – in Vorbereitung"', () => {
      expect(security.de.status.badge).toBe('ISO/IEC 27001:2022 und ISO/IEC 27701 – in Vorbereitung')
    })
    And('neither language claims a certification', () => {
      expect(text).not.toMatch(CERTIFIED)
    })
  })

  Scenario('The page reveals no internal details', ({ Given, Then, And }) => {
    Given('the security page content', () => {
      text = JSON.stringify(security)
    })
    Then('it names no IP address and no host name', () => {
      expect(text).not.toMatch(IP_ADDRESS)
      expect(text).not.toMatch(HOST_NAME)
    })
    And('it mentions neither South Africa nor POPIA', () => {
      expect(text).not.toMatch(SOUTH_AFRICA)
    })
  })

  Scenario('The page has an address in both languages', ({ Given, Then }) => {
    let paths: Record<string, string> = {}
    Given('the site pages', () => {
      paths = { ...pages.security }
    })
    Then('the security page lives at "/en/security" and "/de/sicherheit"', () => {
      expect(paths).toEqual({ en: '/en/security', de: '/de/sicherheit' })
    })
  })

  Scenario('security.txt follows RFC 9116', ({ Given, Then, And }) => {
    let txt: Record<string, string> = {}
    Given('the published security.txt', () => {
      text = readFileSync('public/.well-known/security.txt', 'utf8')
      txt = fields(text)
    })
    Then('its Contact is the company email', () => {
      expect(txt.Contact).toBe(`mailto:${EMAIL}`)
    })
    And('it expires in the future but within a year', () => {
      const expires = Date.parse(txt.Expires)
      expect(expires).toBeGreaterThan(Date.now())
      expect(expires).toBeLessThan(Date.now() + 366 * 24 * 3600 * 1000)
    })
    And('its Canonical is "https://www.datenwissenschaften.com/.well-known/security.txt"', () => {
      expect(txt.Canonical).toBe('https://www.datenwissenschaften.com/.well-known/security.txt')
    })
    And('it mentions neither South Africa nor POPIA', () => {
      expect(text).not.toMatch(SOUTH_AFRICA)
    })
  })
})
