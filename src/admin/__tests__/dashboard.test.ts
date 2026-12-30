import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber'
import { expect } from 'vitest'
import { appRows, companySummary, cpuShare, hostRows, issues, overviewNumbers, overviewSummary, pageIssues, serversSummary, type Facts } from '../dashboard'
import { ago, bytes, jobLabel, localTime, uptimeLabel } from '../format'
import type { App, Inventory, Server } from '../inventory'

const feature = await loadFeature('src/admin/__tests__/dashboard.feature')
const ZONE = 'Europe/Berlin'
const AT = '2026-12-26T08:00:00Z'

const app = (name: string, running = true, memoryMb = 50): App => ({
  name, running, processes: running ? 1 : 0, cpu_percent: 1, memory_bytes: memoryMb * 1e6, domains: [],
})
const server = (host: string, apps: App[]): Server => ({
  host, role: 'web server', online: true, reported_at: AT, metrics: null, apps,
  system: { services: [], units: [], timers: [], jobs: [], reported_at: AT, stale: false },
  monitors: [], uptime: null,
})
describeFeature(feature, ({ Scenario }) => {
  let facts: Facts
  let text = ''

  const healthy = () => {
    const names = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'sumika-app']
    const inventory: Inventory = {
      servers: [server('alpha', names.map((name) => app(name)))],
      uptime: { reported_at: AT, stale: false, others: [] },
      external: [],
    }
    facts = { inventory, timeZone: ZONE, now: new Date('2026-12-26T09:00:00Z') }
  }
  const alpha = () => facts.inventory.servers[0]

  Scenario('All healthy reads as one calm line', ({ Given, When, Then }) => {
    Given('a healthy estate with 9 apps', healthy)
    When('the overview summary is written', () => {
      text = overviewSummary(facts)
    })
    Then('it reads "All 9 apps running."', () => expect(text).toBe('All 9 apps running.'))
  })

  Scenario('One problem comes first', ({ Given, And, When, Then }) => {
    Given('a healthy estate with 9 apps', healthy)
    And('the timer "certbot.timer" on "alpha" failed at "2026-12-26T02:00:00Z"', () => {
      alpha().system!.timers.push({ name: 'certbot.timer', last_run: '2026-12-26T02:00:00Z', result: 'failed' })
    })
    When('the overview summary is written', () => {
      text = overviewSummary(facts)
    })
    Then('it reads "1 issue: alpha · Certificate renewal failed at 26 Dec, 03:00. All 9 apps running."', () =>
      expect(text).toBe('1 issue: alpha · Certificate renewal failed at 26 Dec, 03:00. All 9 apps running.'),
    )
  })

  Scenario('Several problems are counted and the first two named', ({ Given, And, When, Then }) => {
    Given('a healthy estate with 9 apps', healthy)
    And('the timer "certbot.timer" on "alpha" failed at "2026-12-26T02:00:00Z"', () => {
      alpha().system!.timers.push({ name: 'certbot.timer', last_run: '2026-12-26T02:00:00Z', result: 'failed' })
    })
    And('the app "sumika-app" on "alpha" is stopped', () => {
      alpha().apps.find((a) => a.name === 'sumika-app')!.running = false
    })
    And('the check "api.example.com" is down', () => {
      alpha().monitors.push({ name: 'api.example.com', domain: 'api.example.com', status: 'down', day_percent: 96, month_percent: 99 })
    })
    When('the overview summary is written', () => {
      text = overviewSummary(facts)
    })
    Then('it starts with "3 issues: "', () => expect(text.startsWith('3 issues: ')).toBe(true))
    And('it names "alpha · Certificate renewal failed at 26 Dec, 03:00" and "sumika-app stopped" and "and 1 more"', () => {
      expect(text).toContain('3 issues: alpha · Certificate renewal failed at 26 Dec, 03:00; sumika-app stopped; and 1 more.')
      expect(issues(facts)).toHaveLength(3)
    })
    And('it reads on "8 of 9 apps running."', () =>
      expect(text.endsWith('8 of 9 apps running.')).toBe(true),
    )
  })

  Scenario('CPU is shown as a share of the host', ({ Given, Then }) => {
    let share = { text: '', note: '' }
    Given('the app "runner" uses 723.4 % CPU on a host with 12 cores', () => {
      share = cpuShare(723.4, 12)
    })
    Then('its CPU reads "60 %" with the note "723 % of one core, 12 cores"', () =>
      expect(share).toEqual({ text: '60 %', note: '723 % of one core, 12 cores', value: 60.28333333333333 }),
    )
  })

  Scenario('An app on two hosts is one row', ({ Given, When, Then }) => {
    let rows: ReturnType<typeof appRows> = []
    Given('the app "books" runs on "alpha" with 9 MB and on "bravo" with 180 MB', () => {
      healthy()
      facts.inventory.servers = [server('alpha', [app('books', true, 9)]), server('bravo', [app('books', true, 180)])]
    })
    When('the app rows are built', () => {
      rows = appRows(facts)
    })
    Then('there is one "books" row on "alpha, bravo" using 189.0 MB', () => {
      expect(rows).toHaveLength(1)
      expect([rows[0].app, rows[0].hosts, bytes(rows[0].memory)]).toEqual(['books', 'alpha, bravo', '189.0 MB'])
    })
  })

  Scenario('Uptime shows the 30-day figure, and today only when it is below target', ({ Then, And }) => {
    Then('99.95 over 30 days and 100 today reads "100.0 %"', () => expect(uptimeLabel(99.95, 100)).toBe('100.0 %'))
    And('99.12 over 30 days and 96.5 today reads "99.1 % · today 96.5 %"', () =>
      expect(uptimeLabel(99.12, 96.5)).toBe('99.1 % · today 96.5 %'),
    )
  })

  Scenario('Job names read plainly, with the raw name kept', ({ Then, And }) => {
    Then('the job "apt-daily-upgrade.timer" reads "Automatic updates"', () =>
      expect(jobLabel('apt-daily-upgrade.timer')).toBe('Automatic updates'),
    )
    And('the job "backup-nightly.sh" reads "Backup nightly"', () => expect(jobLabel('backup-nightly.sh')).toBe('Backup nightly'))
  })

  Scenario('Times are local, ages are short, sizes have one decimal', ({ Then, And }) => {
    Then('"2026-12-26T02:00:00Z" reads "26 Dec, 03:00" in Berlin', () =>
      expect(localTime('2026-12-26T02:00:00Z', ZONE)).toBe('26 Dec, 03:00'),
    )
    And('"2026-12-26T07:00:00Z" was "2 h ago" at "2026-12-26T09:00:00Z"', () =>
      expect(ago('2026-12-26T07:00:00Z', new Date('2026-12-26T09:00:00Z'))).toBe('2 h ago'),
    )
    And('3040870400 bytes read "3.0 GB"', () => expect(bytes(3040870400)).toBe('3.0 GB'))
  })

  const stopApps = (first: string, second: string) => {
    for (const name of [first, second]) alpha().apps.find((a) => a.name === name)!.running = false
  }
  const stopOnPurpose = (...names: string[]) => {
    for (const name of names) alpha().apps.find((a) => a.name === name)!.stopped_on_purpose = true
  }
  const number = (label: string) => overviewNumbers(facts).find((item) => item.label === label)!

  Scenario('Apps stopped on purpose are greyed, never issues, and not counted as running', ({ Given, And, When, Then }) => {
    Given('a healthy estate with 9 apps', healthy)
    And('the apps "a7" and "a8" on "alpha" are stopped', () => stopApps('a7', 'a8'))
    And('"a7" and "a8" are stopped on purpose', () => {
      stopOnPurpose('a7', 'a8')
    })
    When('the overview summary is written', () => {
      text = overviewSummary(facts)
    })
    Then('it reads "7 of 7 apps active, 2 stopped on purpose."', () =>
      expect(text).toBe('7 of 7 apps active, 2 stopped on purpose.'),
    )
    And('the "a7" row is "off"', () => expect(appRows(facts).find((row) => row.app === 'a7')!.status).toBe('off'))
    And('"Apps running" reads "7 / 7"', () => expect(number('Apps running')).toMatchObject({ value: '7 / 7', status: 'ok' }))
  })

  Scenario('An app stopped by accident is still an issue next to ones stopped on purpose', ({ Given, And, When, Then }) => {
    Given('a healthy estate with 9 apps', healthy)
    And('the apps "a7" and "a8" on "alpha" are stopped', () => stopApps('a7', 'a8'))
    And('"a8" is stopped on purpose', () => {
      stopOnPurpose('a8')
    })
    When('the overview summary is written', () => {
      text = overviewSummary(facts)
    })
    Then('it reads "1 issue: a7 stopped. 7 of 8 apps active, 1 stopped on purpose."', () =>
      expect(text).toBe('1 issue: a7 stopped. 7 of 8 apps active, 1 stopped on purpose.'),
    )
  })

  Scenario('Hosts come from the inventory, with their fullest disk', ({ Given, And, When, Then }) => {
    Given('a healthy estate with 9 apps', healthy)
    And('"alpha" has 4 cores and measured CPU 31, memory 48 and disks "/" 32 and "/data" 77.6 percent', () => {
      alpha().metrics = { cpus: 4, cpu_percent: 31, memory_percent: 48, disks: { '/': { percent: 32 }, '/data': { percent: 77.6 } }, gpus: [] }
    })
    And('the host "bravo" has not reported since "2026-12-26T02:00:00Z"', () => {
      facts.inventory.servers.push({ ...server('bravo', []), online: false, reported_at: '2026-12-26T02:00:00Z' })
    })
    When('the servers summary is written', () => {
      text = serversSummary(facts)
    })
    Then('it reads "1 issue: bravo offline since 26 Dec, 03:00. 1 of 2 hosts reporting."', () =>
      expect(text).toBe('1 issue: bravo offline since 26 Dec, 03:00. 1 of 2 hosts reporting.'),
    )
    And('the host rows read "alpha ok 31 48 77.6; bravo failed - - -"', () =>
      expect(hostRows(facts).map((row) => [row.host, row.status, row.cpu ?? '-', row.memory ?? '-', row.disk ?? '-'].join(' ')).join('; ')).toBe(
        'alpha ok 31 48 77.6; bravo failed - - -',
      ),
    )
  })

  Scenario('A failed outside service is an issue of the company page', ({ Given, And, When, Then }) => {
    Given('a healthy estate with 9 apps', healthy)
    And('the outside services "GitHub" ok, "Dropbox" unknown and "Twitch" failed', () => {
      facts.inventory.external = ([['GitHub', 'ok'], ['Dropbox', 'unknown'], ['Twitch', 'failed']] as const).map(([name, status]) => ({ name, role: 'service', status, detail: '' }))
    })
    When('the company summary is written', () => {
      text = companySummary(facts)
    })
    Then('it reads "1 issue: Twitch failed. 1 of 3 outside services OK."', () => expect(text).toBe('1 issue: Twitch failed. 1 of 3 outside services OK.'))
    And('the company issues link to "/en/admin/company#external"', () =>
      expect(pageIssues(facts, 'company').map((issue) => issue.href)).toEqual(['/en/admin/company#external']),
    )
  })
})
