import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  fetchInventory,
  jobStatus,
  lastRun,
  monitorLine,
  monitorStatus,
  monitorsOf,
  metricsLine,
  serverName,
  serverStatus,
  serviceState,
  serviceStatus,
  size,
  systemFailures,
  systemStatus,
  timerStatus,
  unitState,
  unitStatus,
  uptimeNote,
  uptimeSummary,
  type App,
  type Inventory,
  type Job,
  type Monitor,
  type Server,
  type System,
} from '../inventory'

const ZONE = 'Africa/Johannesburg'
const RUN_AT = '2026-12-14T08:00:00Z'

const system = (stale: boolean): System => ({
  services: [{ name: 'retro-speedlab-db', plugin: 'postgres', running: true, data_bytes: 1048576, links: [] }],
  units: [{ name: 'nginx', state: 'active', enabled: true }],
  timers: [{ name: 'wildcard-certs', last_run: RUN_AT, result: 'success' }],
  jobs: [{ name: 'backup.sh', schedule: '30 20 * * *', last_run: RUN_AT, failed: false }],
  reported_at: RUN_AT,
  stale,
})

const server = (online: boolean, reportedAt: string | null): Server => ({
  host: 'kamado',
  role: 'GPU server',
  online,
  reported_at: reportedAt,
  metrics: null,
  apps: [],
  system: null,
  monitors: [],
  uptime: null,
})

const app = (name: string, running: boolean): App => ({
  name,
  running,
  processes: running ? 1 : 0,
  cpu_percent: 0,
  memory_bytes: 0,
  domains: [],
})

const job = (failed: boolean | null): Job => ({ name: 'backup.sh', schedule: '30 20 * * *', last_run: null, failed })

const monitor = (domain: string | null, status: Monitor['status']): Monitor => ({
  name: domain === null ? 'Backup nightly' : domain,
  domain,
  status,
  day_percent: 99.5,
  month_percent: 99.987,
})

describe('the admin inventory', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('names a server by its label', () => {
    expect(serverName('kamado')).toBe('Kamado')
  })

  it('says whether a server is online, off since its last report or never reported', () => {
    expect(serverStatus(server(true, RUN_AT), ZONE)).toBe('Online')
    expect(serverStatus(server(false, RUN_AT), ZONE)).toBe('Off since 14 Dec 2026, 10:00')
    expect(serverStatus(server(false, null), ZONE)).toBe('No report yet')
  })

  it('shows sizes in MiB or GiB', () => {
    expect(size(0)).toBe('0 MiB')
    expect(size(52428800)).toBe('50 MiB')
    expect(size(1610612736)).toBe('1.5 GiB')
  })

  it('flags a system report that stopped arriving or never came', () => {
    expect(systemStatus(system(false), ZONE)).toBeNull()
    expect(systemStatus(system(true), ZONE)).toBe('System report stale since 14 Dec 2026, 10:00')
    expect(systemStatus(null, ZONE)).toBe('No system report yet')
  })

  it('says when a timer or job last ran', () => {
    expect(lastRun(RUN_AT, ZONE)).toBe('14 Dec 2026, 10:00')
    expect(lastRun(null, ZONE)).toBe('never')
  })

  it('judges services, timers and jobs as ok, failed or unknown', () => {
    expect(unitStatus({ name: 'nginx', state: 'active', enabled: true })).toBe('ok')
    expect(unitStatus({ name: 'fail2ban', state: 'failed', enabled: true })).toBe('failed')
    expect(timerStatus({ name: 'certs', last_run: RUN_AT, result: 'exit-code' })).toBe('failed')
    expect(timerStatus({ name: 'certs', last_run: RUN_AT, result: 'success' })).toBe('ok')
    expect(timerStatus({ name: 'certs', last_run: null, result: 'success' })).toBe('unknown')
    expect(jobStatus(job(true))).toBe('failed')
    expect(jobStatus(job(false))).toBe('ok')
    expect(jobStatus(job(null))).toBe('unknown')
  })

  it('counts a service as failing only when it is failed, or enabled but not active', () => {
    expect(unitStatus({ name: 'fail2ban', state: 'failed', enabled: false })).toBe('failed')
    expect(unitStatus({ name: 'nsd', state: 'inactive', enabled: true })).toBe('failed')
    expect(unitStatus({ name: 'nsd', state: 'inactive', enabled: null })).toBe('failed')
    expect(unitStatus({ name: 'redis-server', state: 'inactive', enabled: false })).toBe('off')
    expect(unitState({ name: 'redis-server', state: 'inactive', enabled: false })).toBe('off')
    expect(unitState({ name: 'nsd', state: 'inactive', enabled: true })).toBe('inactive')
  })

  it('counts a stopped database as failing only when a linked app runs', () => {
    const database = { name: 'shop-db', plugin: 'mysql', running: false, data_bytes: 0, links: ['shop'] }
    expect(serviceStatus(database, [app('shop', true)])).toBe('failed')
    expect(serviceState(database, [app('shop', true)])).toBe('stopped')
    expect(serviceStatus(database, [app('shop', false), app('blog', true)])).toBe('off')
    expect(serviceState(database, [app('shop', false)])).toBe('off')
    expect(serviceStatus({ ...database, links: [] }, [app('shop', true)])).toBe('off')
    expect(serviceStatus({ ...database, running: true }, [])).toBe('ok')
    expect(serviceState({ ...database, running: true }, [])).toBe('running')
  })

  it('lists what fails on a server', () => {
    const failing: System = {
      ...system(false),
      services: [{ name: 'shop-db', plugin: 'mysql', running: false, data_bytes: 0, links: ['shop'] }],
      units: [{ name: 'fail2ban', state: 'failed', enabled: true }],
      jobs: [job(true), job(null)],
    }
    expect(systemFailures(failing, [app('shop', true)])).toEqual([
      'database shop-db stopped',
      'service fail2ban failed',
      'job backup.sh failed',
    ])
    expect(systemFailures(system(false), [])).toEqual([])
  })

  it('leaves a disabled service and the stopped database of a stopped app out of the failures', () => {
    const off: System = {
      ...system(false),
      services: [{ name: 'pricebuddy-db', plugin: 'mysql', running: false, data_bytes: 0, links: ['pricebuddy'] }],
      units: [{ name: 'redis-server', state: 'inactive', enabled: false }],
    }
    expect(systemFailures(off, [app('pricebuddy', false)])).toEqual([])
  })

  it('shows CPU, memory, the fullest disk and each GPU of a server', () => {
    const disks = { root: { percent: 41.2 }, data: { percent: 77.6 } }
    expect(metricsLine({ cpus: 4, cpu_percent: 12.5, memory_percent: 40, disks, gpus: [] })).toBe(
      'CPU 13 % · memory 40 % · disk 78 % (data)',
    )
    expect(metricsLine({ cpus: 4, cpu_percent: 3, memory_percent: 20, disks, gpus: [{ utilization_percent: 6 }] })).toBe(
      'CPU 3 % · memory 20 % · disk 78 % (data) · GPU 6 %',
    )
  })

  it('finds the Uptime Kuma monitors of a domain', () => {
    const watched = [monitor('sitari.life', 'up'), monitor('www.sitari.life', 'down')]
    expect(monitorsOf(watched, 'sitari.life')).toEqual([monitor('sitari.life', 'up')])
    expect(monitorsOf(watched, 'api.sitari.life')).toEqual([])
  })

  it('judges a monitor as ok, failed or unknown', () => {
    expect(monitorStatus(monitor('sitari.life', 'up'))).toBe('ok')
    expect(monitorStatus(monitor('sitari.life', 'maintenance'))).toBe('ok')
    expect(monitorStatus(monitor('sitari.life', 'down'))).toBe('failed')
    expect(monitorStatus(monitor('sitari.life', 'pending'))).toBe('unknown')
    expect(monitorStatus(monitor('sitari.life', 'paused'))).toBe('unknown')
  })

  it('shows a monitor with its status and its uptime over a day and 30 days', () => {
    expect(monitorLine(monitor('sitari.life', 'up'))).toBe('up · 99.50 % day · 99.99 % 30 days')
  })

  it('sums up the uptime of a server', () => {
    const summary = { monitors: 12, down: 1, day_percent: 99.5, month_percent: 99.987 }
    expect(uptimeSummary(summary)).toBe('12 monitors, 1 down · 99.50 % day · 99.99 % 30 days')
  })

  it('flags uptime that stopped arriving or never came', () => {
    expect(uptimeNote({ reported_at: RUN_AT, stale: false, others: [] }, ZONE)).toBeNull()
    expect(uptimeNote({ reported_at: RUN_AT, stale: true, others: [] }, ZONE)).toBe(
      'Uptime Kuma stale since 14 Dec 2026, 10:00',
    )
    expect(uptimeNote(null, ZONE)).toBe('No uptime from Uptime Kuma yet')
  })

  it('fails when the API refuses, so the page shows why', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 401 })))
    await expect(fetchInventory()).rejects.toThrow('The inventory answered 401')
  })

  it('reads the servers and outside services from the same-origin API', async () => {
    const inventory: Inventory = {
      servers: [server(true, RUN_AT)],
      uptime: { reported_at: RUN_AT, stale: false, others: [] },
      external: [{ name: 'Dropbox', role: 'the backup target', status: 'unknown', detail: 'no signal' }],
    }
    const fetched = vi.fn().mockResolvedValue(Response.json(inventory))
    vi.stubGlobal('fetch', fetched)
    expect(await fetchInventory()).toEqual(inventory)
    expect(fetched).toHaveBeenCalledWith('/admin/api/inventory', { credentials: 'same-origin', cache: 'no-store' })
  })
})
