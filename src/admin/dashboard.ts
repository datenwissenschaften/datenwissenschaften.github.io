// One mapping from the inventory to what the admin pages show: rows, issues, numbers and the summaries. Pages only lay these out.
import { jobLabel, localTime, UPTIME_TARGET } from './format'
import { projectOf, type Project } from './groups'
import { jobStatus, monitorStatus, serviceStatus, timerStatus, unitStatus, type HostMetrics, type Inventory, type Monitor, type Status } from './inventory'
import { STATUS_RANK, type KeyNumber } from './ops'

export interface Facts {
  inventory: Inventory
  timeZone: string
  now: Date
}

export type Page = 'company' | 'projects' | 'servers'

export interface Issue {
  text: string
  href: string
  page: Page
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

const ADMIN = '/en/admin'

export const pageHref = (page: Page, anchor: string) => `${ADMIN}/${page}#${anchor}`

/** CPU as a share of the host; containers report it per core, so one busy app can show hundreds of percent. */
export function cpuShare(cpu: number, cores: number | null | undefined) {
  if (!cores) return { text: `${Math.round(cpu)} %`, note: 'of one core', value: cpu }
  const value = cpu / cores
  return { text: `${value < 10 ? value.toFixed(1) : Math.round(value)} %`, note: `${Math.round(cpu)} % of one core, ${cores} cores`, value }
}

/** One row per app; an app that runs on two hosts (such as a proxy and its app) is one row. */
export function appRows(facts: Facts): AppRow[] {
  const rows = new Map<string, AppRow>()
  for (const server of facts.inventory.servers) {
    for (const app of server.apps) {
      const status: Status = app.running ? 'ok' : app.stopped_on_purpose ? 'off' : 'failed'
      const monitors = server.monitors.filter((monitor) => monitor.domain !== null && app.domains.includes(monitor.domain))
      const share = cpuShare(app.cpu_percent, server.metrics?.cpus)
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

export interface HostRow {
  key: string
  status: Status
  host: string
  cpu: number | null
  cores: number | null
  memory: number | null
  disk: number | null
  lastSeen: string | null
}

const fullestDisk = (metrics: HostMetrics) => Math.max(...Object.values(metrics.disks).map((disk) => disk.percent))

export const hostRows = (facts: Facts): HostRow[] =>
  facts.inventory.servers.map(({ host, online, metrics, reported_at }) => ({
    key: host,
    status: online ? 'ok' : 'failed',
    host,
    cpu: metrics?.cpu_percent ?? null,
    cores: metrics?.cpus ?? null,
    memory: metrics?.memory_percent ?? null,
    disk: metrics && fullestDisk(metrics),
    lastSeen: reported_at,
  }))

/** What needs attention, most urgent first: broken jobs and services, stopped apps, failing checks, outside services. */
export function issues(facts: Facts): Issue[] {
  const { inventory, timeZone } = facts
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
  for (const service of inventory.external.filter((item) => item.status === 'failed')) {
    found.push({ text: `${service.name} failed`, href: pageHref('company', 'external'), page: 'company' })
  }
  return found
}

export function issueSentence(found: Issue[]): string | null {
  if (!found.length) return null
  const [first, second] = found.map((issue) => issue.text)
  if (found.length === 1) return `1 issue: ${first}.`
  if (found.length === 2) return `2 issues: ${first}; ${second}.`
  return `${found.length} issues: ${first}; ${second}; and ${found.length - 2} more.`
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

export const overviewSummary = (facts: Facts) => sentences(issueSentence(issues(facts)), appsSentence(facts))

export const pageIssues = (facts: Facts, page: Page) => issues(facts).filter((issue) => issue.page === page)

const servicesOk = ({ inventory }: Facts) => `${inventory.external.filter((item) => item.status === 'ok').length} of ${inventory.external.length}`

export const companySummary = (facts: Facts) =>
  sentences(issueSentence(pageIssues(facts, 'company')), `${servicesOk(facts)} outside services OK.`)

export function projectsSummary(facts: Facts): string {
  const down = checkRows(facts).filter((row) => row.status === 'failed').length
  const below = appRows(facts).filter((row) => row.uptime !== null && row.uptime < UPTIME_TARGET).length
  const uptime = below ? `${below} ${below === 1 ? 'app is' : 'apps are'} below ${UPTIME_TARGET} % over 30 days.` : null
  return sentences(issueSentence(pageIssues(facts, 'projects')), appsSentence(facts), down ? null : 'All checks up.', uptime)
}

const hostsReporting = ({ inventory }: Facts) => `${inventory.servers.filter((server) => server.online).length} of ${inventory.servers.length}`

export const serversSummary = (facts: Facts) =>
  sentences(issueSentence(pageIssues(facts, 'servers')), `${hostsReporting(facts)} hosts reporting.`)

const worst = (values: (number | null)[]) => {
  const found = values.filter((value): value is number => value !== null)
  return found.length ? Math.min(...found) : null
}

export function overviewNumbers(facts: Facts): KeyNumber[] {
  const { rows: apps, active, running } = appCounts(facts)
  const uptime = worst(apps.map((row) => row.uptime))
  const failedJobs = jobRows(facts).filter((row) => row.status === 'failed').length
  return [
    { label: 'Apps running', value: `${running} / ${active}`, status: running === active ? 'ok' : 'failed' },
    { label: 'Worst 30-day uptime', value: uptime === null ? '–' : `${uptime.toFixed(1)} %`, status: uptime !== null && uptime < UPTIME_TARGET ? 'failed' : 'ok' },
    { label: 'Hosts reporting', value: hostsReporting(facts) },
    { label: 'Failed jobs', value: String(failedJobs), status: failedJobs ? 'failed' : 'ok' },
  ]
}

export const companyNumbers = (facts: Facts): KeyNumber[] => [{ label: 'Outside services OK', value: servicesOk(facts) }]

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
  const failedJobs = jobRows(facts).filter((row) => row.status === 'failed').length
  const down = checkRows(facts).filter((row) => row.status === 'failed').length
  return [
    { label: 'Hosts reporting', value: hostsReporting(facts) },
    { label: 'Failed jobs', value: String(failedJobs), status: failedJobs ? 'failed' : 'ok' },
    { label: 'Checks down', value: String(down), status: down ? 'failed' : 'ok' },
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
