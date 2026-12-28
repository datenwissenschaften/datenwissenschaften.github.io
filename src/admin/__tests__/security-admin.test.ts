import { readFileSync } from 'node:fs'
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber'
import { expect, vi } from 'vitest'
import { evidenceStatus, fetchSecurity, fixSplit, fixText, type Overview, type Target } from '../security'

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

  const target = (critical: number, high: number, fixable: Target['fixable']): Target => ({
    target: 'x',
    kind: 'image',
    category: 'trivy',
    critical,
    high,
    fixable,
    scanned: '2026-12-26',
  })

  Scenario('Critical and high findings split into those with a fix and those without one yet', ({ Given, And, Then }) => {
    const rows: Target[] = []
    Given('a target with 5 critical and 1 high, 3 critical and 1 high of them with a fix', () => {
      rows.push(target(5, 1, { critical: 3, high: 1 }))
    })
    And('a target with 0 critical and 3 high, none of them with a fix', () => {
      rows.push(target(0, 3, { critical: 0, high: 0 }))
    })
    Then('the split is 4 with a fix and 5 without a fix yet', () =>
      expect(fixSplit(rows)).toEqual({ withFix: 4, withoutFix: 5 }),
    )
    And('the split reads "4 with a fix, 5 without a fix yet"', () =>
      expect(fixText({ withFix: 4, withoutFix: 5 })).toBe('4 with a fix, 5 without a fix yet'),
    )
  })

  Scenario('The split is unknown unless every target says which findings have a fix', ({ Given, And, Then }) => {
    const rows: Target[] = []
    Given('a target with 5 critical and 1 high, 3 critical and 1 high of them with a fix', () => {
      rows.push(target(5, 1, { critical: 3, high: 1 }))
    })
    And('a host with 1 critical and 0 high that says nothing about fixes', () => {
      rows.push(target(1, 0, null))
    })
    Then('the split is unknown', () => expect(fixSplit(rows)).toBeNull())
  })

  Scenario('Targets uploaded before the split still load, with the split unknown', ({ Given, When, Then, And }) => {
    const row = (name: string) => result?.company.targets.rows.find((found) => found.target === name)
    Given('the admin API answers with an overview', () => answer(200, OVERVIEW))
    When('the admin area loads the security overview', load)
    Then('"proxy:1.27", uploaded without fix data, has an unknown split', () => {
      expect(row('proxy:1.27')).not.toHaveProperty('fixable')
      expect(fixSplit([row('proxy:1.27')!])).toBeNull()
    })
    And('"base-image:1.0" has 57 with a fix and 10 without a fix yet', () =>
      expect(fixSplit([row('base-image:1.0')!])).toEqual({ withFix: 57, withoutFix: 10 }),
    )
  })
})
