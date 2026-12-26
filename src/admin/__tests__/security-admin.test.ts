import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber'
import { expect, vi } from 'vitest'
import {
  countsLine,
  evidenceStatus,
  fetchSecurity,
  percent,
  severities,
  summaryHtml,
  type Overview,
} from '../security'

const feature = await loadFeature('src/admin/__tests__/security-admin.feature')

const OVERVIEW: Overview = {
  today: '2026-12-26',
  evidence: [{ category: 'trivy', status: 'fresh', date: '2026-12-20', counts: { high: 1 }, summary: 'ok', history: [] }],
  uptime: { rows: [], error: null },
  hosts: { rows: [], error: 'not configured' },
  alerts: { rows: [], error: 'not connected' },
  events: [],
}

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

  Scenario('The history has a column for every severity it has seen', ({ Given, Then }) => {
    let history: { date: string; counts: Record<string, number> }[] = []
    Given('a history with "high" on one day and "critical" and "low" on another', () => {
      history = [
        { date: '2026-12-20', counts: { high: 1 } },
        { date: '2026-12-13', counts: { critical: 0, low: 4 } },
      ]
    })
    Then('the history columns are "critical, high, low"', () =>
      expect(severities(history)).toEqual(['critical', 'high', 'low']),
    )
  })

  Scenario('A summary is rendered without raw HTML', ({ Then, And }) => {
    let html = ''
    Then('the summary "**2 open ports** <script>alert(1)</script>" renders "<strong>2 open ports</strong>"', () => {
      html = summaryHtml('**2 open ports** <script>alert(1)</script>')
      expect(html).toContain('<strong>2 open ports</strong>')
    })
    And('the rendered summary has no script element', () => expect(html).not.toContain('<script>'))
  })

  Scenario('Figures read plainly', ({ Then, And }) => {
    Then('the percentage 40.25 reads "40.3%"', () => expect(percent(40.25)).toBe('40.3%'))
    And('a missing percentage reads "–"', () => expect(percent(null)).toBe('–'))
    And('the counts {"high": 1, "low": 2} read "high 1 · low 2"', () =>
      expect(countsLine({ high: 1, low: 2 })).toBe('high 1 · low 2'),
    )
  })
})
