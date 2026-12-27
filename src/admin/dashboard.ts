// One mapping from the inventory and the security overview to what the admin pages show: rows, issues, numbers
// and the summaries. Pages only lay these out.
import { ago, HIGH_FINDINGS_THRESHOLD, jobLabel, localTime, minutesSince, UPTIME_TARGET, whole } from './format'
import { projectOf, type Project } from './groups'
import { jobStatus, monitorStatus, serviceStatus, timerStatus, unitStatus, type Inventory, type Monitor, type Status } from './inventory'
import { STATUS_RANK, type KeyNumber } from './ops'
import type { Evidence, Iso, Overview, Wazuh } from './security'

export interface Facts {
  inventory: Inventory
  overview: Overview
  timeZone: string
  now: Date
}

export type Page = 'company' | 'projects' | 'servers'

export interface Issue {
  text: string
  href: string
  page: Page
  // a warning needs attention but is no failure
  status?: 'warn'
}

export interface AppRow {
  key: string
  status: Status
  app: string
  project: Project
  hosts: string
  processes: number
  cpu: number | null
  cpuText: string
  cpuNote: string
  memory: number
  uptime: number | null
  uptimeDay: number | null
  urls: string[]
}

const HOST_REPORT_MINUTES = 15
const DAY_MS = 86_400_000
const ADMIN = '/en/admin'

export const pageHref = (page: Page, anchor: string) => `${ADMIN}/${page}#${anchor}`

/** CPU as a share of the host; containers report it per core, so one busy app can show hundreds of percent. */
export function cpuShare(cpu: number, cores: number | null | undefined) {
  if (!cores) return { text: `${Math.round(cpu)} %`, note: 'of one core', value: cpu }
  const value = cpu / cores
  return { text: `${value < 10 ? value.toFixed(1) : Math.round(value)} %`, note: `${Math.round(cpu)} % of one core, ${cores} cores`, value }
}

const coresOf = (facts: Facts, host: string) =>
  facts.overview.hosts.rows.find((row) => row.name.toLowerCase() === host.toLowerCase())?.cores ?? null

/** One row per app; an app that runs on two hosts (such as a proxy and its app) is one row. */
export function appRows(facts: Facts): AppRow[] {
  const rows = new Map<string, AppRow>()
  const intended = new Set(facts.overview.projects.stopped_on_purpose)
  for (const server of facts.inventory.servers) {
    for (const app of server.apps) {
      const status: Status = app.running ? 'ok' : intended.has(app.name) ? 'off' : 'failed'
      const monitors = server.monitors.filter((monitor) => monitor.domain !== null && app.domains.includes(monitor.domain))
      const share = cpuShare(app.cpu_percent, coresOf(facts, server.host))
      const found = rows.get(app.name)
      const months = monitors.map((monitor) => monitor.month_percent)
      const days = monitors.map((monitor) => monitor.day_percent)
      if (found === undefined) {
        rows.set(app.name, {
          key: app.name,
          status,
          app: app.name,
          project: projectOf(app.name),
          hosts: server.host,
          processes: app.processes,
          cpu: app.running ? share.value : null,
          cpuText: app.running ? share.text : '–',
          cpuNote: share.note,
          memory: app.memory_bytes,
          uptime: months.length ? Math.min(...months) : null,
          uptimeDay: days.length ? Math.min(...days) : null,
          urls: [...app.domains],
        })
        continue
      }
      found.hosts = `${found.hosts}, ${server.host}`
      found.processes += app.processes
      found.memory += app.memory_bytes
      // failed wins; a part that runs wins over one stopped on purpose
      if (status === 'failed' || (status === 'ok' && found.status === 'off')) found.status = status
      if (app.running && (found.cpu === null || share.value > found.cpu)) {
        Object.assign(found, { cpu: share.value, cpuText: share.text, cpuNote: share.note })
      }
      if (months.length) found.uptime = Math.min(found.uptime ?? 100, ...months)
      if (days.length) found.uptimeDay = Math.min(found.uptimeDay ?? 100, ...days)
      found.urls = [...new Set([...found.urls, ...app.domains])]
    }
  }
  return [...rows.values()]
}

export interface JobRow {
  key: string
  status: Status
  host: string
  job: string
  raw: string
  kind: string
  lastRun: string | null
  result: string
}

export function jobRows(facts: Facts): JobRow[] {
  return facts.inventory.servers.flatMap((server) => {
    const system = server.system
    if (system === null) return []
    return [
      ...system.timers.map((timer) => ({
        key: `${server.host}-t-${timer.name}`, status: timerStatus(timer), host: server.host, job: jobLabel(timer.name),
        raw: timer.name, kind: 'timer', lastRun: timer.last_run, result: timer.last_run === null ? 'not run yet' : timer.result,
      })),
      ...system.jobs.map((job) => ({
        key: `${server.host}-j-${job.name}`, status: jobStatus(job), host: server.host, job: jobLabel(job.name),
        raw: job.name, kind: job.schedule, lastRun: job.last_run, result: job.failed === null ? 'no log' : job.failed ? 'failed' : 'success',
      })),
    ]
  })
}

export interface CheckRow {
  key: string
  status: Status
  check: string
  host: string
  uptime: number
  day: number
}

export function checkRows(facts: Facts): CheckRow[] {
  const row = (monitor: Monitor, host: string, index: number): CheckRow => ({
    key: `${host}-${index}-${monitor.name}`, status: monitorStatus(monitor), check: monitor.domain ?? monitor.name,
    host, uptime: monitor.month_percent, day: monitor.day_percent,
  })
  const others = facts.inventory.uptime?.others ?? []
  return [
    ...facts.inventory.servers.flatMap((server) => server.monitors.map((monitor, index) => row(monitor, server.host, index))),
    ...others.map((monitor, index) => row(monitor, '–', index)),
  ]
}

export const ageInDays = (evidence: Evidence, today: string) =>
  evidence.date ? Math.round((Date.parse(today) - Date.parse(evidence.date)) / DAY_MS) : null

/** What needs attention, most urgent first: broken jobs and services, stopped apps, failing checks, deadlines. */
export function issues(facts: Facts): Issue[] {
  const { inventory, overview, timeZone, now } = facts
  const found: Issue[] = []
  for (const server of inventory.servers) {
    if (!server.online) {
      const since = server.reported_at ? ` since ${localTime(server.reported_at, timeZone)}` : ''
      found.push({ text: `${server.host} offline${since}`, href: pageHref('servers', 'hosts'), page: 'servers' })
    }
    const system = server.system
    if (system === null) continue
    for (const timer of system.timers.filter((item) => timerStatus(item) === 'failed')) {
      const at = timer.last_run ? ` at ${localTime(timer.last_run, timeZone)}` : ''
      found.push({ text: `${server.host} · ${jobLabel(timer.name)} failed${at}`, href: pageHref('servers', 'jobs'), page: 'servers' })
    }
    for (const job of system.jobs.filter((item) => jobStatus(item) === 'failed')) {
      found.push({ text: `${server.host} · ${jobLabel(job.name)} failed`, href: pageHref('servers', 'jobs'), page: 'servers' })
    }
    for (const unit of system.units.filter((item) => unitStatus(item) === 'failed')) {
      found.push({ text: `${server.host} · ${jobLabel(unit.name)} ${unit.state}`, href: pageHref('servers', 'jobs'), page: 'servers' })
    }
    for (const service of system.services.filter((item) => serviceStatus(item, server.apps) === 'failed')) {
      found.push({ text: `${server.host} · database ${service.name} stopped`, href: pageHref('projects', 'apps'), page: 'projects' })
    }
  }
  for (const row of appRows(facts).filter((item) => item.status === 'failed')) {
    found.push({ text: `${row.app} stopped`, href: pageHref('projects', 'apps'), page: 'projects' })
  }
  for (const row of checkRows(facts).filter((item) => item.status === 'failed')) {
    found.push({ text: `${row.check} down`, href: pageHref('servers', 'checks'), page: 'servers' })
  }
  for (const deadline of overview.company.calendar.rows.filter((item) => item.status === 'failed')) {
    found.push({ text: `${deadline.subject} ${deadline.kind} expires in ${deadline.days} days`, href: pageHref('servers', 'calendar'), page: 'servers' })
  }
  // in-scope devices are ISO issues (isoIssues); every other agent belongs to server operations
  const devices = new Set(overview.iso.devices.rows.map((row) => row.agent))
  for (const agent of overview.company.wazuh.agents.rows.filter((item) => item.status !== 'active' && !devices.has(item.name))) {
    found.push({ text: `Wazuh agent ${agent.name} ${agent.status.replace('_', ' ')}`, href: pageHref('servers', 'wazuh'), page: 'servers' })
  }
  for (const tool of overview.company.tools.rows.filter((item) => !item.up)) {
    found.push({ text: `${tool.name} not answering`, href: pageHref('company', 'tools'), page: 'servers' })
  }
  for (const host of overview.servers.mamori.rows) {
    if (host.security_updates > 0) {
      found.push({ text: `${host.host}: ${host.security_updates} security updates pending`, href: pageHref('servers', 'updates'), page: 'servers' })
    }
    if (host.reboot_required) {
      found.push({ text: `${host.host} needs a reboot`, href: pageHref('servers', 'updates'), page: 'servers' })
    }
  }
  for (const peer of overview.servers.wireguard.rows.filter((item) => item.latest_handshake === null)) {
    found.push({ text: `${peer.name} has never connected over WireGuard`, href: pageHref('servers', 'network'), page: 'servers' })
  }
  const report = overview.hosts.received_at
  if (report && minutesSince(report, now) > HOST_REPORT_MINUTES) {
    found.push({ text: `Host statistics stale, last ${ago(report, now)}`, href: pageHref('servers', 'hosts'), page: 'servers' })
  }
  const findings = findingsText(overview)
  if (findings) found.push({ text: findings, href: pageHref('servers', 'evidence'), page: 'servers', status: 'warn' })
  return [...found, ...isoIssues(overview.iso)]
}

/** The ISO page's issues: only certification scope C (devices, Vaultwarden and its host, the ISMS). */
export function isoIssues(iso: Iso): Issue[] {
  const found: Issue[] = []
  const add = (text: string, anchor: string, status?: 'warn') => found.push({ text, href: pageHref('company', anchor), page: 'company', ...(status ? { status } : {}) })
  for (const row of iso.devices.rows) {
    if (row.status === 'not enrolled') add(`${row.device} not enrolled in Wazuh`, 'devices', 'warn')
    else if (row.status !== 'active') add(`Wazuh agent ${row.agent} (${row.device}) ${row.status.replace('_', ' ')}`, 'devices')
  }
  const { uptime, backup, image, host } = iso.vaultwarden
  if (uptime && uptime.status !== 'up') add(`Vaultwarden ${uptime.status}`, 'vaultwarden')
  if (backup?.counts?.last_run_failed) add('Vaultwarden backup failed in its last run', 'vaultwarden')
  if (backup?.counts?.restore_test_ok === 0) add('Vaultwarden restore test failed', 'vaultwarden')
  if (host?.security_updates) add(`${host.host}, Vaultwarden's host: ${plural(host.security_updates, 'security update')} pending`, 'vaultwarden')
  if (host?.reboot_required) add(`${host.host}, Vaultwarden's host, needs a reboot`, 'vaultwarden')
  if (!iso.tooling.ok) add(`ISMS tooling not OK: ${iso.tooling.problems.join('; ')}`, 'isms')
  for (const deadline of iso.deadlines.rows.filter((row) => row.status === 'failed')) add(`${deadline.subject} due in ${deadline.days} days`, 'isms')
  const { critical, high } = iso.findings
  if (critical || high > HIGH_FINDINGS_THRESHOLD) add(`${critical ? `${whole(critical)} critical` : `${whole(high)} high`} findings in Vaultwarden's image`, 'vaultwarden', 'warn')
  if (image.error) add("Vaultwarden's image not scanned", 'vaultwarden', 'warn')
  return found
}

const list = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`)

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

/** "202 critical findings in 18 images and 4 hosts; most in a, b and c", or null when nothing warns. */
export function findingsText(overview: Overview): string | null {
  const { findings, targets } = overview.company
  const critical = findings.critical ?? 0
  const high = findings.high ?? 0
  const severity = critical > 0 ? 'critical' : high > HIGH_FINDINGS_THRESHOLD ? 'high' : null
  if (severity === null) return null
  const where = Object.entries(targets.affected[severity])
    .sort((a, b) => b[1] - a[1])
    .map(([kind, count]) => plural(count, kind))
  const worst = targets.rows.filter((row) => row[severity] > 0).slice(0, 3).map((row) => row.target)
  const count = severity === 'critical' ? critical : high
  return `${whole(count)} ${severity} findings${where.length ? ` in ${list(where)}` : ''}${worst.length ? `; most in ${list(worst)}` : ''}`
}

const findingsSentence = (overview: Overview) => {
  const text = findingsText(overview)
  return text ? `${text}.` : null
}

/** Issues only; warnings get their own sentence. */
export function wazuhText(wazuh: Pick<Wazuh, 'error' | 'total' | 'by_level' | 'by_agent'>): string {
  if (wazuh.error || wazuh.total === undefined) return ''
  const levels = Object.entries(wazuh.by_level ?? {})
    .sort(([a], [b]) => Number(b) - Number(a))
    .map(([level, count]) => `${count} at level ${level}`)
  const agents = Object.entries(wazuh.by_agent ?? {}).map(([name, count]) => `${name} ${count}`)
  const byLevel = levels.length ? `: ${levels.join(', ')}` : ''
  const byAgent = agents.length ? ` By agent: ${agents.join(', ')}.` : ''
  return `${plural(wazuh.total, 'alert')} at level 7 and above in 24 h${byLevel}.${byAgent}`
}

export function issueSentence(all: Issue[]): string | null {
  const found = all.filter((issue) => issue.status !== 'warn')
  if (!found.length) return null
  const [first, second] = found.map((issue) => issue.text)
  if (found.length === 1) return `1 issue: ${first}.`
  if (found.length === 2) return `2 issues: ${first}; ${second}.`
  return `${found.length} issues: ${first}; ${second}; and ${found.length - 2} more.`
}

export function evidenceSentence(evidence: Evidence[], today: string): string {
  const stale = evidence.filter((item) => item.status === 'stale')
  const missing = evidence.filter((item) => item.status === 'missing').map((item) => item.category)
  const staleText = stale.map((item) => `${item.category} (${ageInDays(item, today)} days)`)
  const base = stale.length ? `Evidence fresh except ${list(staleText)}` : 'Evidence fresh'
  return missing.length ? `${base}; none yet for ${list(missing)}.` : `${base}.`
}

export function updatesSentence(overview: Overview): string | null {
  const pending = overview.servers.mamori.rows.filter((row) => row.pending_updates > 0)
  if (!pending.length) return null
  const [first, ...rest] = pending.map((row) => `${row.pending_updates}${row === pending[0] ? ' updates pending' : ''} on ${row.host}`)
  return rest.length ? `${first} and ${list(rest)}.` : `${first}.`
}

/** Apps that should run, and how many of them do; apps stopped on purpose count apart. */
function appCounts(facts: Facts) {
  const rows = appRows(facts)
  const off = rows.filter((row) => row.status === 'off').length
  return { rows, off, active: rows.length - off, running: rows.filter((row) => row.status === 'ok').length }
}

export function appsSentence(facts: Facts): string {
  const { off, active, running } = appCounts(facts)
  if (off) return `${running} of ${active} apps active, ${off} stopped on purpose.`
  return running === active ? `All ${active} apps running.` : `${running} of ${active} apps running.`
}

const sentences = (...parts: (string | null)[]) => parts.filter((part): part is string => part !== null).join(' ')

export const overviewSummary = (facts: Facts) =>
  sentences(
    issueSentence(issues(facts)),
    appsSentence(facts),
    findingsSentence(facts.overview),
    evidenceSentence(facts.overview.evidence, facts.overview.today),
    updatesSentence(facts.overview),
  )

export const pageIssues = (facts: Facts, page: Page) => issues(facts).filter((issue) => issue.page === page)

/** The ISO page: certification scope C only; server operations read on the Servers page. */
export function companySummary(facts: Facts): string {
  const { iso, today } = facts.overview
  const next = iso.deadlines.rows[0]
  // a deadline within a week is already an issue; otherwise name the next one
  const deadline = next && next.status !== 'failed' ? `Next ISMS deadline: ${next.subject} in ${next.days} days.` : null
  return sentences(issueSentence(pageIssues(facts, 'company')), evidenceSentence(iso.evidence, today), iso.tooling.ok ? 'ISMS tooling OK.' : null, deadline)
}

export function projectsSummary(facts: Facts): string {
  const down = checkRows(facts).filter((row) => row.status === 'failed').length
  const below = appRows(facts).filter((row) => row.uptime !== null && row.uptime < UPTIME_TARGET).length
  const uptime = below ? `${below} ${below === 1 ? 'app is' : 'apps are'} below ${UPTIME_TARGET} % over 30 days.` : null
  return sentences(issueSentence(pageIssues(facts, 'projects')), appsSentence(facts), down ? null : 'All checks up.', uptime)
}

export function serversSummary(facts: Facts): string {
  const hosts = facts.overview.hosts.rows.length
  const reporting = hosts ? `${hosts} hosts reporting.` : 'No host statistics yet.'
  return sentences(issueSentence(pageIssues(facts, 'servers')), findingsSentence(facts.overview), reporting, updatesSentence(facts.overview))
}

const worst = (values: (number | null)[]) => {
  const found = values.filter((value): value is number => value !== null)
  return found.length ? Math.min(...found) : null
}

export function overviewNumbers(facts: Facts): KeyNumber[] {
  const { rows: apps, active, running } = appCounts(facts)
  const uptime = worst(apps.map((row) => row.uptime))
  const failedJobs = jobRows(facts).filter((row) => row.status === 'failed').length
  const ages = facts.overview.evidence.map((item) => ageInDays(item, facts.overview.today)).filter((age): age is number => age !== null)
  return [
    { label: 'Apps running', value: `${running} / ${active}`, status: running === active ? 'ok' : 'failed' },
    { label: 'Worst 30-day uptime', value: uptime === null ? '–' : `${uptime.toFixed(1)} %`, status: uptime !== null && uptime < UPTIME_TARGET ? 'failed' : 'ok' },
    { label: 'Hosts reporting', value: String(facts.overview.hosts.rows.length) },
    { label: 'Failed jobs', value: String(failedJobs), status: failedJobs ? 'failed' : 'ok' },
    { label: 'Freshest evidence', value: ages.length ? `${Math.min(...ages)} d` : '–' },
    { label: 'Stalest evidence', value: ages.length ? `${Math.max(...ages)} d` : '–', status: facts.overview.evidence.some((item) => item.status === 'stale') ? 'failed' : 'ok' },
  ]
}

export function companyNumbers(facts: Facts): KeyNumber[] {
  const { findings, evidence, deadlines, tooling, wazuh } = facts.overview.iso
  const stale = evidence.filter((item) => item.status !== 'fresh').length
  const next = deadlines.rows[0]
  return [
    { label: 'Critical in scope', value: whole(findings.critical), status: findings.critical ? 'warn' : 'ok' },
    { label: 'High in scope', value: whole(findings.high), status: findings.high > HIGH_FINDINGS_THRESHOLD ? 'warn' : 'ok' },
    { label: 'Stale evidence', value: String(stale), status: stale ? 'failed' : 'ok' },
    { label: 'Next ISMS deadline', value: next ? `${next.days} d` : '–', status: next?.status ?? 'ok' },
    { label: 'ISMS tooling', value: tooling.ok ? 'OK' : 'Not OK', status: tooling.ok ? 'ok' : 'failed' },
    { label: 'Device alerts (24 h)', value: wazuh.error || wazuh.total === undefined ? '–' : whole(wazuh.total) },
  ]
}

export function projectNumbers(facts: Facts): KeyNumber[] {
  const { rows: apps, active, running } = appCounts(facts)
  const down = checkRows(facts).filter((row) => row.status === 'failed').length
  const uptime = worst(apps.map((row) => row.uptime))
  return [
    { label: 'Projects', value: String(new Set(apps.map((row) => row.project)).size) },
    { label: 'Apps running', value: `${running} / ${active}`, status: running === active ? 'ok' : 'failed' },
    { label: 'Checks down', value: String(down), status: down ? 'failed' : 'ok' },
    { label: 'Worst 30-day uptime', value: uptime === null ? '–' : `${uptime.toFixed(1)} %`, status: uptime !== null && uptime < UPTIME_TARGET ? 'failed' : 'ok' },
  ]
}

export function serverNumbers(facts: Facts): KeyNumber[] {
  const { mamori, dns } = facts.overview.servers
  const { findings, wazuh } = facts.overview.company
  const pending = mamori.rows.reduce((sum, row) => sum + row.pending_updates, 0)
  const reboots = mamori.rows.filter((row) => row.reboot_required).length
  const failedJobs = jobRows(facts).filter((row) => row.status === 'failed').length
  const down = checkRows(facts).filter((row) => row.status === 'failed').length
  const blocked = dns.rows[0]
  return [
    { label: 'Hosts reporting', value: String(facts.overview.hosts.rows.length) },
    { label: 'Pending updates', value: mamori.rows.length ? String(pending) : '–' },
    { label: 'Reboots needed', value: mamori.rows.length ? String(reboots) : '–', status: reboots ? 'failed' : 'ok' },
    { label: 'Failed jobs', value: String(failedJobs), status: failedJobs ? 'failed' : 'ok' },
    { label: 'Checks down', value: String(down), status: down ? 'failed' : 'ok' },
    { label: 'DNS blocked today', value: blocked ? `${blocked.percent.toFixed(1)} %` : '–' },
    { label: 'Critical findings', value: whole(findings.critical ?? 0), status: findings.critical ? 'warn' : 'ok' },
    { label: 'High findings', value: whole(findings.high ?? 0), status: (findings.high ?? 0) > HIGH_FINDINGS_THRESHOLD ? 'warn' : 'ok' },
    { label: 'Wazuh alerts (24 h)', value: wazuh.error || wazuh.total === undefined ? '–' : whole(wazuh.total) },
  ]
}

export interface ProjectRow {
  project: Project
  status: Status
  apps: AppRow[]
  stopped: string[]
  uptime: number | null
}

/** Projects with problems first and those stopped on purpose last; each carries its app rows. */
export function projectRows(facts: Facts): ProjectRow[] {
  const apps = appRows(facts)
  const down = new Set(checkRows(facts).filter((row) => row.status === 'failed').map((row) => row.check))
  const projects = [...new Set(apps.map((row) => row.project))]
  return projects
    .map((project) => {
      const mine = apps.filter((row) => row.project === project)
      const stopped = mine.filter((row) => row.status === 'failed').map((row) => row.app)
      const failing = stopped.length > 0 || mine.some((row) => row.urls.some((url) => down.has(url)))
      const status: Status = failing ? 'failed' : mine.every((row) => row.status === 'off') ? 'off' : 'ok'
      return { project, status, apps: mine, stopped, uptime: worst(mine.map((row) => row.uptime)) }
    })
    .sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status])
}
