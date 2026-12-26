import { readFileSync } from 'node:fs'
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber'
import { expect, vi } from 'vitest'
import { evidenceStatus, fetchSecurity, type Overview } from '../security'

const feature = await loadFeature('src/admin/__tests__/security-admin.feature')

const OVERVIEW = JSON.parse(readFileSync('src/admin/__fixtures__/overview.json', 'utf8')) as Overview

describeFeature(feature, ({ Scenario }) => {
  let calls: [string, RequestInit | undefined][] = []
  let result: Overview | null = null
  let failure = ''

  const answer = (status: number, body: unknown) => {
    calls = []
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      calls.push([url, init])
      return new Response(JSON.stringify(body), { status })
    })
  }

  const load = async () => {
    result = null
    failure = ''
    try {
      result = await fetchSecurity()
    } catch (error) {
      failure = (error as Error).message
    }
  }

  Scenario("The overview comes from the site's own admin API", ({ Given, When, Then, And }) => {
    Given('the admin API answers with an overview', () => answer(200, OVERVIEW))
    When('the admin area loads the security overview', load)
    Then('it asked "/admin/api/security" on the same origin', () => {
      expect(calls).toHaveLength(1)
      expect(calls[0][0]).toBe('/admin/api/security')
      expect(calls[0][1]?.credentials).toBe('same-origin')
    })
    And('it got the overview', () => expect(result).toEqual(OVERVIEW))
  })

  Scenario('A refused read says why', ({ Given, When, Then }) => {
    Given('the admin API answers 401', () => answer(401, {}))
    When('the admin area loads the security overview', load)
    Then('the error says "The security overview answered 401"', () =>
      expect(failure).toBe('The security overview answered 401'),
    )
  })

  Scenario('Evidence freshness uses the admin colours', ({ Then, And }) => {
    Then('"fresh" evidence is "ok"', () => expect(evidenceStatus('fresh')).toBe('ok'))
    And('"stale" evidence is "failed"', () => expect(evidenceStatus('stale')).toBe('failed'))
    And('"missing" evidence is "unknown"', () => expect(evidenceStatus('missing')).toBe('unknown'))
  })
})
