import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  fetchInventory,
  jobStatus,
  lastRun,
  problems,
  serverName,
  serverStatus,
  size,
  systemStatus,
  timerStatus,
  unitStatus,
  type Inventory,
  type Job,
  type Server,
  type System,
} from '../inventory'

const ZONE = 'Africa/Johannesburg'
const RUN_AT = '2026-12-14T08:00:00Z'

const system = (stale: boolean): System => ({
  services: [{ name: 'retro-speedlab-db', plugin: 'postgres', running: true, data_bytes: 1048576, links: [] }],
  units: [{ name: 'nginx', state: 'active' }],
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
  apps: [],
  system: null,
})

const job = (failed: boolean | null): Job => ({ name: 'backup.sh', schedule: '30 20 * * *', last_run: null, failed })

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
    expect(unitStatus({ name: 'nginx', state: 'active' })).toBe('ok')
    expect(unitStatus({ name: 'fail2ban', state: 'failed' })).toBe('failed')
    expect(timerStatus({ name: 'certs', last_run: RUN_AT, result: 'exit-code' })).toBe('failed')
    expect(timerStatus({ name: 'certs', last_run: RUN_AT, result: 'success' })).toBe('ok')
    expect(timerStatus({ name: 'certs', last_run: null, result: 'success' })).toBe('unknown')
    expect(jobStatus(job(true))).toBe('failed')
    expect(jobStatus(job(false))).toBe('ok')
    expect(jobStatus(job(null))).toBe('unknown')
  })

  it('counts what fails on a server', () => {
    const failing: System = {
      ...system(false),
      services: [{ name: 'shop-db', plugin: 'mysql', running: false, data_bytes: 0, links: [] }],
      units: [{ name: 'fail2ban', state: 'failed' }],
      jobs: [job(true), job(null)],
    }
    expect(problems({ ...server(true, RUN_AT), system: failing })).toBe(3)
    expect(problems({ ...server(true, RUN_AT), system: system(false) })).toBe(0)
    expect(problems(server(true, RUN_AT))).toBe(0)
  })

  it('fails when the API refuses, so the page shows why', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 401 })))
    await expect(fetchInventory()).rejects.toThrow('The inventory answered 401')
  })

  it('reads the servers and outside services from the same-origin API', async () => {
    const inventory: Inventory = {
      servers: [server(true, RUN_AT)],
      external: [{ name: 'Dropbox', role: 'the backup target', status: 'unknown', detail: 'no signal' }],
    }
    const fetched = vi.fn().mockResolvedValue(Response.json(inventory))
    vi.stubGlobal('fetch', fetched)
    expect(await fetchInventory()).toEqual(inventory)
    expect(fetched).toHaveBeenCalledWith('/admin/api/inventory', { credentials: 'same-origin', cache: 'no-store' })
  })
})
