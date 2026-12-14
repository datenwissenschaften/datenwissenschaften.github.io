// The servers and outside services come from the RetroSpeedLab API, proxied same-origin behind the owner's sign-in.
export const ADMIN_PATH = '/en/admin'
const INVENTORY_URL = '/admin/api/inventory'
const MIB = 1024 ** 2
const GIB = 1024 ** 3
const ACTIVE = 'active'
const TIMER_SUCCESS = 'success'
const MONITOR_STATUS: Record<Monitor['status'], Status> = {
  up: 'ok',
  maintenance: 'ok',
  down: 'failed',
  pending: 'unknown',
  paused: 'unknown',
}

export type Status = 'ok' | 'failed' | 'unknown'

export interface App {
  name: string
  running: boolean
  processes: number
  cpu_percent: number
  memory_bytes: number
  domains: string[]
}

export interface Service {
  name: string
  plugin: string
  running: boolean
  data_bytes: number
  links: string[]
}

export interface Unit {
  name: string
  state: string
}

export interface Timer {
  name: string
  last_run: string | null
  result: string
}

export interface Job {
  name: string
  schedule: string
  last_run: string | null
  failed: boolean | null
}

export interface System {
  services: Service[]
  units: Unit[]
  timers: Timer[]
  jobs: Job[]
  reported_at: string
  stale: boolean
}

export interface Monitor {
  name: string
  domain: string | null
  status: 'up' | 'down' | 'pending' | 'maintenance' | 'paused'
  day_percent: number
  month_percent: number
}

export interface ServerUptime {
  monitors: number
  down: number
  day_percent: number
  month_percent: number
}

export interface Uptime {
  reported_at: string
  stale: boolean
  others: Monitor[]
}

export interface Server {
  host: string
  role: string
  online: boolean
  reported_at: string | null
  apps: App[]
  system: System | null
  monitors: Monitor[]
  uptime: ServerUptime | null
}

export interface External {
  name: string
  role: string
  status: Status
  detail: string
}

export interface Inventory {
  servers: Server[]
  uptime: Uptime | null
  external: External[]
}

export async function fetchInventory(): Promise<Inventory> {
  const response = await fetch(INVENTORY_URL, { credentials: 'same-origin', cache: 'no-store' })
  if (!response.ok) throw new Error(`The inventory answered ${response.status}`)
  return (await response.json()) as Inventory
}

export const serverName = (host: string) => `${host.charAt(0).toUpperCase()}${host.slice(1)}`

const moment = (iso: string, timeZone: string) =>
  new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone })

export function serverStatus(server: Server, timeZone: string): string {
  if (server.online) return 'Online'
  if (server.reported_at === null) return 'No report yet'
  return `Off since ${moment(server.reported_at, timeZone)}`
}

export function systemStatus(system: System | null, timeZone: string): string | null {
  if (system === null) return 'No system report yet'
  return system.stale ? `System report stale since ${moment(system.reported_at, timeZone)}` : null
}

export const lastRun = (iso: string | null, timeZone: string) => (iso === null ? 'never' : moment(iso, timeZone))

export const size = (bytes: number) => (bytes >= GIB ? `${(bytes / GIB).toFixed(1)} GiB` : `${Math.round(bytes / MIB)} MiB`)

export const unitStatus = (unit: Unit): Status => (unit.state === ACTIVE ? 'ok' : 'failed')

export function timerStatus(timer: Timer): Status {
  if (timer.last_run === null) return 'unknown'
  return timer.result === TIMER_SUCCESS ? 'ok' : 'failed'
}

export function jobStatus(job: Job): Status {
  if (job.failed === null) return 'unknown'
  return job.failed ? 'failed' : 'ok'
}

export const monitorsOf = (server: Server, domain: string) => server.monitors.filter((monitor) => monitor.domain === domain)

export const monitorStatus = (monitor: Monitor): Status => MONITOR_STATUS[monitor.status]

const uptimes = (day: number, month: number) => `${day.toFixed(2)} % day · ${month.toFixed(2)} % 30 days`

export const monitorLine = (monitor: Monitor) =>
  `${monitor.status} · ${uptimes(monitor.day_percent, monitor.month_percent)}`

export const uptimeSummary = (uptime: ServerUptime) =>
  `${uptime.monitors} monitors, ${uptime.down} down · ${uptimes(uptime.day_percent, uptime.month_percent)}`

export function uptimeNote(uptime: Uptime | null, timeZone: string): string | null {
  if (uptime === null) return 'No uptime from Uptime Kuma yet'
  return uptime.stale ? `Uptime Kuma stale since ${moment(uptime.reported_at, timeZone)}` : null
}

export function problems(server: Server): number {
  if (server.system === null) return 0
  const { services, units, timers, jobs } = server.system
  return [
    ...services.map((service) => (service.running ? 'ok' : 'failed')),
    ...units.map(unitStatus),
    ...timers.map(timerStatus),
    ...jobs.map(jobStatus),
  ].filter((status) => status === 'failed').length
}
