import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber'
import { expect } from 'vitest'
import { type Status } from '../inventory'
import { chooseSort, overall, sortRows, tabAfter, tabFromHash, type Attention, type Sort } from '../ops'

const feature = await loadFeature('src/admin/__tests__/ops-kit.feature')

interface Row {
  name: string
  status: Status
  cpu: number | null
}

const row = (name: string, status: Status = 'ok', cpu: number | null = null): Row => ({ name, status, cpu })
const cpus = (rows: Row[]) => rows.map((r) => (r.cpu === null ? 'none' : String(r.cpu))).join(', ')

describeFeature(feature, ({ Scenario, ScenarioOutline }) => {
  let rows: Row[] = []
  let sorted: Row[] = []
  let sort: Sort = { key: 'status', direction: 'asc' }

  Scenario('Problems sort before healthy rows by default', ({ Given, When, Then }) => {
    Given('rows "alpha" ok, "bravo" failed, "charlie" unknown, "delta" off and "echo" warn', () => {
      rows = [row('alpha', 'ok'), row('bravo', 'failed'), row('charlie', 'unknown'), row('delta', 'off'), row('echo', 'warn')]
    })
    When('they are sorted by status', () => {
      sorted = sortRows(rows, { key: 'status', direction: 'asc' })
    })
    Then('the order is "bravo, echo, charlie, alpha, delta"', () => {
      expect(sorted.map((r) => r.name).join(', ')).toBe('bravo, echo, charlie, alpha, delta')
    })
  })

  Scenario('Numbers sort numerically and missing values go last either way', ({ Given, When, Then }) => {
    Given('rows with CPU 12.5, 3, none and 100', () => {
      rows = [row('a', 'ok', 12.5), row('b', 'ok', 3), row('c', 'ok', null), row('d', 'ok', 100)]
    })
    When('they are sorted by CPU ascending', () => {
      sorted = sortRows(rows, { key: 'cpu', direction: 'asc' })
    })
    Then('the CPU order is "3, 12.5, 100, none"', () => expect(cpus(sorted)).toBe('3, 12.5, 100, none'))
    When('they are sorted by CPU descending', () => {
      sorted = sortRows(rows, { key: 'cpu', direction: 'desc' })
    })
    Then('the CPU order is "100, 12.5, 3, none"', () => expect(cpus(sorted)).toBe('100, 12.5, 3, none'))
  })

  Scenario('Text sorts by natural order, ignoring case', ({ Given, When, Then }) => {
    Given('rows named "app10", "App2" and "app1"', () => {
      rows = [row('app10'), row('App2'), row('app1')]
    })
    When('they are sorted by name ascending', () => {
      sorted = sortRows(rows, { key: 'name', direction: 'asc' })
    })
    Then('the name order is "app1, App2, app10"', () => {
      expect(sorted.map((r) => r.name).join(', ')).toBe('app1, App2, app10')
    })
  })

  Scenario('Clicking a header sorts by it, clicking again reverses it', ({ Given, When, Then }) => {
    Given('the table is sorted by "status" ascending', () => {
      sort = { key: 'status', direction: 'asc' }
    })
    When('the "cpu" header is chosen', () => {
      sort = chooseSort(sort, 'cpu', true)
    })
    Then('the table is sorted by "cpu" descending', () => expect(sort).toEqual({ key: 'cpu', direction: 'desc' }))
    When('the "cpu" header is chosen again', () => {
      sort = chooseSort(sort, 'cpu', true)
    })
    Then('the table is sorted by "cpu" ascending', () => expect(sort).toEqual({ key: 'cpu', direction: 'asc' }))
  })

  ScenarioOutline('Tabs follow the arrow, Home and End keys and wrap around', ({ Given, When, Then }, variables) => {
    let focus = 0
    Given('tab <from> of 4 has focus', () => {
      focus = Number(variables.from)
    })
    When('the <key> key is pressed', () => {
      focus = tabAfter(focus, variables.key, 4)
    })
    Then('tab <to> has focus', () => expect(focus).toBe(Number(variables.to)))
  })

  Scenario('A link to a section opens its tab', ({ Given, Then, And }) => {
    let ids: string[] = []
    Given('the tabs "overview, apps, jobs"', () => {
      ids = ['overview', 'apps', 'jobs']
    })
    Then('the address "#jobs" opens tab 2', () => expect(tabFromHash('#jobs', ids)).toBe(2))
    And('the address "#unknown" opens tab 0', () => expect(tabFromHash('#unknown', ids)).toBe(0))
  })

  Scenario('The status strip is OK without issues', ({ Given, Then }) => {
    let items: Attention[] = []
    Given('no attention items', () => {
      items = []
    })
    Then('the strip says "OK" and is "ok"', () => expect(overall(items)).toEqual({ label: 'OK', status: 'ok' }))
  })

  Scenario('The status strip counts the issues', ({ Given, Then }) => {
    let items: Attention[] = []
    Given('1 attention item', () => {
      items = [{ text: 'a' }]
    })
    Then('the strip says "1 issue" and is "failed"', () =>
      expect(overall(items)).toEqual({ label: '1 issue', status: 'failed' }),
    )
    Given('3 attention items', () => {
      items = [{ text: 'a' }, { text: 'b' }, { text: 'c' }]
    })
    Then('the strip says "3 issues" and is "failed"', () =>
      expect(overall(items)).toEqual({ label: '3 issues', status: 'failed' }),
    )
  })

  Scenario('The status strip counts warnings apart from issues', ({ Given, Then }) => {
    let items: Attention[] = []
    Given('2 warnings', () => {
      items = [{ text: 'a', status: 'warn' }, { text: 'b', status: 'warn' }]
    })
    Then('the strip says "2 warnings" and is "warn"', () => expect(overall(items)).toEqual({ label: '2 warnings', status: 'warn' }))
    Given('1 attention item and 1 warning', () => {
      items = [{ text: 'a' }, { text: 'b', status: 'warn' }]
    })
    Then('the strip says "1 issue, 1 warning" and is "failed"', () =>
      expect(overall(items)).toEqual({ label: '1 issue, 1 warning', status: 'failed' }),
    )
  })
})
