import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber'
import { expect } from 'vitest'
import { appRows, companyNumbers, companySummary, cpuShare, issues, overviewNumbers, overviewSummary, pageIssues, serverNumbers, serversSummary, wazuhText, type Facts } from '../dashboard'
import { ago, bytes, jobLabel, localTime, ruleHosts, uptimeLabel } from '../format'
import { overall } from '../ops'
import type { App, Inventory, Server } from '../inventory'
import type { Overview } from '../security'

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
const overview = (): Overview => ({
  today: '2026-12-26',
  evidence: [{ category: 'trivy', status: 'fresh', date: '2026-12-26', counts: {}, summary: '', history: [] }],
  uptime: { rows: [], error: null }, hosts: { rows: [], error: null }, alerts: { rows: [], error: 'slot' },
  events: [],
  company: { findings: {}, targets: { rows: [], error: 'no targets reported yet', affected: { critical: {}, high: {} } }, isms: { rows: [], error: 'slot' }, business: { rows: [], error: 'slot' },
    bookings: { rows: [], error: 'slot' }, tools: { rows: [], error: null }, calendar: { rows: [], error: null },
    wazuh: { rows: [], error: 'no report yet', agents: { rows: [], error: 'not configured' } } },
  servers: { mamori: { rows: [], error: 'no report yet' }, wireguard: { rows: [], error: 'no report yet' },
    dns: { rows: [], error: 'not configured' } },
  projects: { github: { rows: [], error: 'slot' }, stopped_on_purpose: [] },
  iso: {
    devices: { rows: [
      { device: "Martin's PC", agent: 'zenbook', status: 'active', alerts: 0, by_level: {}, sca: null },
      { device: 'MacBook Air', agent: 'macbook-air', status: 'not enrolled', alerts: 0, by_level: {}, sca: null },
    ], error: null },
    wazuh: { rows: [], error: null, total: 0, by_level: {} },
    vaultwarden: {
      uptime: { name: 'vault', domain: 'vault.example', status: 'up', day_percent: 100, month_percent: 99.95 },
      backup: { category: 'backup-vaultwarden', status: 'fresh', date: '2026-12-26', counts: { last_run_failed: 0, restore_test_ok: 1 }, history: [] },
      image: { rows: [], error: 'not scanned' },
      host: { host: 'mado', received_at: AT, pending_updates: 0, security_updates: 0, reboot_required: false, last_boot: null, ufw: 'active', fail2ban: 'active', crowdsec: 'active', mamori_version: null },
    },
    findings: { critical: 0, high: 0 },
    evidence: [{ category: 'backup-vaultwarden', status: 'fresh', date: '2026-12-26', counts: {}, summary: '', history: [] }],
    deadlines: { rows: [{ subject: 'Internal audit', date: '2027-03-15', days: 78, status: 'ok' }], error: null },
    tooling: { ok: true, problems: [] },
  },
})

describeFeature(feature, ({ Scenario, ScenarioOutline }) => {
  let facts: Facts
  let text = ''

  const healthy = () => {
    const names = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'sitari-app']
    const inventory: Inventory = {
      servers: [server('alpha', names.map((name) => app(name)))],
      uptime: { reported_at: AT, stale: false, others: [] },
      external: [],
    }
    facts = { inventory, overview: overview(), timeZone: ZONE, now: new Date('2026-12-26T09:00:00Z') }
  }
  const alpha = () => facts.inventory.servers[0]

  Scenario('All healthy reads as one calm line', ({ Given, When, Then }) => {
    Given('a healthy estate with 9 apps and fresh evidence', healthy)
    When('the overview summary is written', () => {
      text = overviewSummary(facts)
    })
    Then('it reads "All 9 apps running. Evidence fresh."', () => expect(text).toBe('All 9 apps running. Evidence fresh.'))
  })

  Scenario('One problem comes first', ({ Given, And, When, Then }) => {
    Given('a healthy estate with 9 apps and fresh evidence', healthy)
    And('the timer "certbot.timer" on "alpha" failed at "2026-12-26T02:00:00Z"', () => {
      alpha().system!.timers.push({ name: 'certbot.timer', last_run: '2026-12-26T02:00:00Z', result: 'failed' })
    })
    When('the overview summary is written', () => {
      text = overviewSummary(facts)
    })
    Then('it reads "1 issue: alpha · Certificate renewal failed at 26 Dec, 03:00. All 9 apps running. Evidence fresh."', () =>
      expect(text).toBe('1 issue: alpha · Certificate renewal failed at 26 Dec, 03:00. All 9 apps running. Evidence fresh.'),
    )
  })

  Scenario('Several problems are counted and the first two named', ({ Given, And, When, Then }) => {
    Given('a healthy estate with 9 apps and fresh evidence', healthy)
    And('the timer "certbot.timer" on "alpha" failed at "2026-12-26T02:00:00Z"', () => {
      alpha().system!.timers.push({ name: 'certbot.timer', last_run: '2026-12-26T02:00:00Z', result: 'failed' })
    })
    And('the app "sitari-app" on "alpha" is stopped', () => {
      alpha().apps.find((a) => a.name === 'sitari-app')!.running = false
    })
    And('the check "api.example.com" is down', () => {
      alpha().monitors.push({ name: 'api.example.com', domain: 'api.example.com', status: 'down', day_percent: 96, month_percent: 99 })
    })
    And('"greenbone" evidence is 31 days old', () => {
      facts.overview.evidence.push({ category: 'greenbone', status: 'stale', date: '2026-11-25', counts: {}, summary: '', history: [] })
    })
    And('"bravo" has 15 updates pending, none for security', () => {
      facts.overview.servers.mamori = { rows: [{ host: 'bravo', received_at: AT, pending_updates: 15, security_updates: 0,
        reboot_required: false, last_boot: AT, ufw: 'active', fail2ban: 'active', crowdsec: 'active', mamori_version: '2' }], error: null }
    })
    When('the overview summary is written', () => {
      text = overviewSummary(facts)
    })
    Then('it starts with "3 issues: "', () => expect(text.startsWith('3 issues: ')).toBe(true))
    And('it names "alpha · Certificate renewal failed at 26 Dec, 03:00" and "sitari-app stopped" and "and 1 more"', () => {
      expect(text).toContain('3 issues: alpha · Certificate renewal failed at 26 Dec, 03:00; sitari-app stopped; and 1 more.')
      expect(issues(facts).filter((issue) => issue.status !== 'warn')).toHaveLength(3)
    })
    And('it reads on "8 of 9 apps running. Evidence fresh except greenbone (31 days). 15 updates pending on bravo."', () =>
      expect(text.endsWith('8 of 9 apps running. Evidence fresh except greenbone (31 days). 15 updates pending on bravo.')).toBe(true),
    )
  })

  Scenario('Pending security updates and a needed reboot are issues', ({ Given, And, When, Then }) => {
    const mamori = (host: string, security: number, reboot: boolean) => ({ host, received_at: AT, pending_updates: security,
      security_updates: security, reboot_required: reboot, last_boot: AT, ufw: 'active', fail2ban: 'active', crowdsec: 'active', mamori_version: '2' })
    Given('a healthy estate with 9 apps and fresh evidence', healthy)
    And('"kamado" has 15 security updates pending', () => {
      facts.overview.servers.mamori = { rows: [mamori('kamado', 15, false)], error: null }
    })
    And('"mado" needs a reboot', () => {
      facts.overview.servers.mamori.rows.push(mamori('mado', 0, true))
    })
    When('the overview summary is written', () => {
      text = overviewSummary(facts)
    })
    Then('it starts with "2 issues: kamado: 15 security updates pending; mado needs a reboot."', () =>
      expect(text.startsWith('2 issues: kamado: 15 security updates pending; mado needs a reboot.')).toBe(true),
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

  Scenario('A Wazuh rule names its hosts, the three busiest and how many more', ({ Then, And }) => {
    const hosts = (listed: string) => Object.fromEntries(listed.split(', ').map((pair) => [pair.split('=')[0], Number(pair.split('=')[1])]))
    Then('the rule hosts "zenbook=353, mado=12" read "zenbook 353, mado 12"', () =>
      expect(ruleHosts(hosts('zenbook=353, mado=12'))).toBe('zenbook 353, mado 12'),
    )
    And('the rule hosts "a=5, b=4, c=3, d=2, e=1" read "a 5, b 4, c 3 +2"', () =>
      expect(ruleHosts(hosts('e=1, a=5, d=2, b=4, c=3'))).toBe('a 5, b 4, c 3 +2'),
    )
    And('no rule hosts read "–"', () => expect(ruleHosts(undefined)).toBe('–'))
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
  const number = (label: string) => [...overviewNumbers(facts), ...companyNumbers(facts), ...serverNumbers(facts)].find((item) => item.label === label)!

  Scenario('Apps stopped on purpose are greyed, never issues, and not counted as running', ({ Given, And, When, Then }) => {
    Given('a healthy estate with 9 apps and fresh evidence', healthy)
    And('the apps "a7" and "a8" on "alpha" are stopped', () => stopApps('a7', 'a8'))
    And('"a7" and "a8" are stopped on purpose', () => {
      facts.overview.projects.stopped_on_purpose = ['a7', 'a8']
    })
    When('the overview summary is written', () => {
      text = overviewSummary(facts)
    })
    Then('it reads "7 of 7 apps active, 2 stopped on purpose. Evidence fresh."', () =>
      expect(text).toBe('7 of 7 apps active, 2 stopped on purpose. Evidence fresh.'),
    )
    And('the "a7" row is "off"', () => expect(appRows(facts).find((row) => row.app === 'a7')!.status).toBe('off'))
    And('"Apps running" reads "7 / 7"', () => expect(number('Apps running')).toMatchObject({ value: '7 / 7', status: 'ok' }))
  })

  Scenario('An app stopped by accident is still an issue next to ones stopped on purpose', ({ Given, And, When, Then }) => {
    Given('a healthy estate with 9 apps and fresh evidence', healthy)
    And('the apps "a7" and "a8" on "alpha" are stopped', () => stopApps('a7', 'a8'))
    And('"a8" is stopped on purpose', () => {
      facts.overview.projects.stopped_on_purpose = ['a8']
    })
    When('the overview summary is written', () => {
      text = overviewSummary(facts)
    })
    Then('it reads "1 issue: a7 stopped. 7 of 8 apps active, 1 stopped on purpose. Evidence fresh."', () =>
      expect(text).toBe('1 issue: a7 stopped. 7 of 8 apps active, 1 stopped on purpose. Evidence fresh.'),
    )
  })

  const findings = (critical: number, high: number, affected: Overview['company']['targets']['affected']) => {
    facts.overview.company.findings = { critical, high, medium: 10 }
    facts.overview.company.targets = { rows: [], error: null, affected }
  }

  Scenario('Critical findings give a warning that names where they are', ({ Given, And, When, Then }) => {
    Given('a healthy estate with 9 apps and fresh evidence', healthy)
    And('the scans found 202 critical and 4799 high findings, the critical ones in 12 images and 2 hosts', () =>
      findings(202, 4799, { critical: { host: 2, image: 12 }, high: { image: 20, host: 2 } }),
    )
    And('the most affected targets are "image-a:1, host-b, image-c:2, image-d:3"', () => {
      facts.overview.company.targets.rows = ['image-a:1', 'host-b', 'image-c:2', 'image-d:3'].map((target, index) => ({
        target, kind: target.startsWith('host') ? 'host' : 'image', category: 'trivy', critical: 50 - index, high: 100, scanned: '2026-12-26',
      }))
    })
    When('the servers summary is written', () => {
      text = serversSummary(facts)
    })
    Then('it reads "202 critical findings in 12 images and 2 hosts; most in image-a:1, host-b and image-c:2. No host statistics yet."', () =>
      expect(text).toBe('202 critical findings in 12 images and 2 hosts; most in image-a:1, host-b and image-c:2. No host statistics yet.'),
    )
    And('the servers status is "1 warning" and "warn"', () =>
      expect(overall(pageIssues(facts, 'servers'))).toEqual({ label: '1 warning', status: 'warn' }),
    )
    And('"Critical findings" reads "202" and is "warn"', () => expect(number('Critical findings')).toMatchObject({ value: '202', status: 'warn' }))
    And('"High findings" reads "4,799" and is "warn"', () => expect(number('High findings')).toMatchObject({ value: '4,799', status: 'warn' }))
  })

  ScenarioOutline('High findings warn above the threshold', ({ Given, And, When, Then }, variables) => {
    Given('a healthy estate with 9 apps and fresh evidence', healthy)
    And('the scans found 0 critical and <high> high findings, the high ones in <high> images', () => {
      const high = Number(variables.high)
      findings(0, high, { critical: {}, high: high ? { image: high } : {} })
    })
    When('the servers summary is written', () => {
      text = serversSummary(facts)
    })
    Then('the servers status is "<label>" and "<status>"', () =>
      expect(overall(pageIssues(facts, 'servers'))).toEqual({ label: variables.label, status: variables.status }),
    )
  })

  Scenario('Wazuh alerts read by level and agent, and an agent that is not active is an issue', ({ Given, And, When, Then }) => {
    Given('a healthy estate with 9 apps and fresh evidence', healthy)
    And('Wazuh counted 1 alert at level 12 and 2 at level 7 in 24 hours, all from "laptop"', () => {
      facts.overview.company.wazuh = {
        ...facts.overview.company.wazuh, error: null, total: 3, by_level: { '12': 1, '7': 2 }, by_agent: { laptop: 3 },
        since: '2026-12-25T09:00:00+00:00', received_at: AT,
        rows: [{ id: '19007', description: 'SCA check failed', level: 7, count: 2 }, { id: '62123', description: 'Malware', level: 12, count: 1 }],
      }
    })
    And('the Wazuh agent "laptop" is "disconnected"', () => {
      facts.overview.company.wazuh.agents = { rows: [{ name: 'laptop', status: 'disconnected' }], error: null }
    })
    When('the servers summary is written', () => {
      text = serversSummary(facts)
    })
    Then('it starts with "1 issue: Wazuh agent laptop disconnected."', () => expect(text.startsWith('1 issue: Wazuh agent laptop disconnected.')).toBe(true))
    And('the Wazuh line reads "3 alerts at level 7 and above in 24 h: 1 at level 12, 2 at level 7. By agent: laptop 3."', () =>
      expect(wazuhText(facts.overview.company.wazuh)).toBe('3 alerts at level 7 and above in 24 h: 1 at level 12, 2 at level 7. By agent: laptop 3.'),
    )
    And('"Wazuh alerts (24 h)" reads "3"', () => expect(number('Wazuh alerts (24 h)')).toMatchObject({ value: '3' }))
  })

  const iso = () => facts.overview.iso
  const ISO_LINE = 'Evidence fresh. ISMS tooling OK. Next ISMS deadline: Internal audit in 78 days.'

  Scenario('The ISO summary shows only certification scope C, never server findings or other agents', ({ Given, And, When, Then }) => {
    Given('a healthy estate with 9 apps and fresh evidence', healthy)
    And('the scans found 202 critical and 4799 high findings, the critical ones in 12 images and 2 hosts', () =>
      findings(202, 4799, { critical: { host: 2, image: 12 }, high: { image: 20, host: 2 } }),
    )
    And('the Wazuh agent "mado" is "disconnected"', () => {
      facts.overview.company.wazuh.agents = { rows: [{ name: 'mado', status: 'disconnected' }], error: null }
    })
    When('the company summary is written', () => {
      text = companySummary(facts)
    })
    Then(`it reads "${ISO_LINE}"`, () => expect(text).toBe(ISO_LINE))
    And('the company attention lists "MacBook Air not enrolled in Wazuh; Vaultwarden\'s image not scanned"', () =>
      expect(pageIssues(facts, 'company').map((issue) => issue.text).join('; ')).toBe("MacBook Air not enrolled in Wazuh; Vaultwarden's image not scanned"),
    )
    And('"Critical in scope" reads "0" and is "ok"', () => expect(number('Critical in scope')).toMatchObject({ value: '0', status: 'ok' }))
  })

  Scenario('Vaultwarden, its host and the PC are ISO issues', ({ Given, And, When, Then }) => {
    Given('a healthy estate with 9 apps and fresh evidence', healthy)
    And('Vaultwarden\'s backup is 3 days old and its host "mado" has 2 security updates pending', () => {
      iso().evidence = [{ category: 'backup-vaultwarden', status: 'stale', date: '2026-12-23', counts: {}, summary: '', history: [] }]
      iso().vaultwarden.host!.security_updates = 2
    })
    And('the Wazuh agent of "Martin\'s PC" is "disconnected"', () => {
      iso().devices.rows[0].status = 'disconnected'
    })
    When('the company summary is written', () => {
      text = companySummary(facts)
    })
    const expected = "2 issues: Wazuh agent zenbook (Martin's PC) disconnected; mado, Vaultwarden's host: 2 security updates pending. Evidence fresh except backup-vaultwarden (3 days). ISMS tooling OK. Next ISMS deadline: Internal audit in 78 days."
    Then(`it reads "${expected}"`, () => expect(text).toBe(expected))
  })

  Scenario('ISMS tooling is one line', ({ Given, And, When, Then }) => {
    Given('a healthy estate with 9 apps and fresh evidence', healthy)
    And('ISMS tooling has the problem "ISMS not answering"', () => {
      iso().tooling = { ok: false, problems: ['ISMS not answering'] }
    })
    When('the company summary is written', () => {
      text = companySummary(facts)
    })
    Then('it starts with "1 issue: ISMS tooling not OK: ISMS not answering."', () =>
      expect(text.startsWith('1 issue: ISMS tooling not OK: ISMS not answering.')).toBe(true),
    )
  })
})
