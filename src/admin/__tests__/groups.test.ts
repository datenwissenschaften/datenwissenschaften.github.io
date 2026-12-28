import { describe, expect, it } from 'vitest'
import { externalGroups, groupSummary, needsAttention, projectGroups, projectOf } from '../groups'
import type { App, External, Inventory, Monitor, Server, System } from '../inventory'

const RUN_AT = '2026-12-14T08:00:00Z'

const app = (name: string, running: boolean, domains: string[]): App => ({
  name,
  running,
  processes: running ? 1 : 0,
  cpu_percent: 1.5,
  memory_bytes: 52428800,
  domains,
})

const monitor = (domain: string | null, status: Monitor['status'], month: number): Monitor => ({
  name: domain === null ? 'Backup nightly' : domain,
  domain,
  status,
  day_percent: 100,
  month_percent: month,
})

const server = (host: string, apps: App[], monitors: Monitor[], system: System | null): Server => ({
  host,
  role: 'web server',
  online: true,
  reported_at: RUN_AT,
  metrics: null,
  apps,
  system,
  monitors,
  uptime: null,
})

const external = (name: string, status: External['status']): External => ({
  name,
  role: 'a role',
  status,
  detail: 'a detail',
})

describe('the admin groups', () => {
  it('maps each app to its project by its name, and unknown apps to Other', () => {
    expect(projectOf('retro-speedlab-backend')).toBe('RetroSpeedLab')
    expect(projectOf('retro-speedlab-coverage')).toBe('Datenwissenschaften')
    expect(projectOf('retro-speedlab-grafana')).toBe('Owner tools')
    expect(projectOf('retro-speedlab-lan')).toBe('Owner tools')
    expect(projectOf('retro-speedlab-tools')).toBe('Owner tools')
    expect(projectOf('retro-speedlab-tempo')).toBe('Owner tools')
    expect(projectOf('retro-speedlab-experiments-postgres')).toBe('RetroSpeedLab')
    expect(projectOf('datenwissenschaften')).toBe('Datenwissenschaften')
    expect(projectOf('datenwissenschaften-ask')).toBe('Datenwissenschaften')
    expect(projectOf('sumika-api')).toBe('Sumika')
    expect(projectOf('remote-kompass')).toBe('Remote Kompass')
    expect(projectOf('helderbergremote')).toBe('Helderberg Remote')
    expect(projectOf('pricebuddy')).toBe('teeam.me')
    expect(projectOf('bugs')).toBe('Owner tools')
    expect(projectOf('finance-lan')).toBe('Owner tools')
    expect(projectOf('knotbase-redirect')).toBe('Other')
    expect(projectOf('vaulted')).toBe('Other')
  })

  it('groups the apps of every server by project, in project order, and leaves out empty projects', () => {
    const mado = server('mado', [app('sumika', true, []), app('retro-speedlab-backend', true, [])], [], null)
    const kura = server('kura', [app('retro-speedlab-lake', false, []), app('investment', true, [])], [], null)
    const groups = projectGroups([mado, kura])
    expect(groups.map((group) => group.project)).toEqual(['RetroSpeedLab', 'Sumika', 'Other'])
    const [speedlab] = groups
    expect(speedlab.running.map(({ app, host }) => `${host}/${app.name}`)).toEqual(['mado/retro-speedlab-backend'])
    expect(speedlab.stopped.map(({ app, host }) => `${host}/${app.name}`)).toEqual(['kura/retro-speedlab-lake'])
  })

  it('gives each app the monitors of its domains and sums up its group', () => {
    const monitors = [monitor('sumika.datenwissenschaften.com', 'down', 97.5), monitor('api.sumika.datenwissenschaften.com', 'up', 99.9)]
    const apps = [app('sumika', true, ['sumika.datenwissenschaften.com']), app('sumika-api', true, ['api.sumika.datenwissenschaften.com'])]
    const [sumika] = projectGroups([server('kura', [...apps, app('sumika-old', false, [])], monitors, null)])
    expect(sumika.running[0].monitors).toEqual([monitors[0]])
    expect(sumika).toMatchObject({ down: 1, worstUptime: 97.5 })
    expect(groupSummary(sumika)).toBe('2/3 running · 1 down · worst 97.50 % 30 days')
  })

  it('sums up a group without monitors', () => {
    const [other] = projectGroups([server('mado', [app('investment', true, [])], [], null)])
    expect(groupSummary(other)).toBe('1/1 running')
  })

  it('groups the outside services by kind, and unknown ones under Other', () => {
    const services = [external('Anthropic', 'ok'), external('Twitch', 'ok'), external('GoDaddy', 'ok')]
    const groups = externalGroups([...services, external('Mystery', 'unknown')])
    expect(groups.map(({ name, services }) => [name, services.map((service) => service.name)])).toEqual([
      ['Platforms', ['Twitch']],
      ['Registrars', ['GoDaddy']],
      ['AI providers', ['Anthropic']],
      ['Other', ['Mystery']],
    ])
  })

  it('gathers everything failing or down, but not what is off on purpose', () => {
    const system: System = {
      services: [
        { name: 'shop-db', plugin: 'mysql', running: false, data_bytes: 0, links: ['sumika'] },
        { name: 'pricebuddy-db', plugin: 'mysql', running: false, data_bytes: 0, links: ['pricebuddy'] },
      ],
      units: [
        { name: 'fail2ban', state: 'failed', enabled: true },
        { name: 'nginx', state: 'active', enabled: true },
        { name: 'redis-server', state: 'inactive', enabled: false },
      ],
      timers: [{ name: 'wildcard-certs', last_run: RUN_AT, result: 'exit-code' }],
      jobs: [{ name: 'backup.sh', schedule: '30 20 * * *', last_run: RUN_AT, failed: true }],
      reported_at: RUN_AT,
      stale: false,
    }
    const inventory: Inventory = {
      servers: [
        server(
          'mado',
          [app('sumika', true, ['sumika.datenwissenschaften.com']), app('pricebuddy', false, [])],
          [monitor('sumika.datenwissenschaften.com', 'down', 98)],
          system,
        ),
      ],
      uptime: {
        reported_at: RUN_AT,
        stale: false,
        others: [monitor(null, 'down', 90), monitor(null, 'up', 100), monitor(null, 'paused', 0)],
      },
      external: [external('Twitch', 'failed'), external('GitHub', 'ok')],
    }
    expect(needsAttention(inventory)).toEqual([
      'Mado · sumika.datenwissenschaften.com down',
      'Mado · database shop-db stopped',
      'Mado · service fail2ban failed',
      'Mado · timer wildcard-certs exit-code',
      'Mado · job backup.sh failed',
      'Uptime Kuma · Backup nightly down',
      'Twitch · a detail',
    ])
  })
})
