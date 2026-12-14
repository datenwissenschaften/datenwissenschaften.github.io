import {
  monitorStatus,
  serverName,
  systemFailures,
  type App,
  type External,
  type Inventory,
  type Monitor,
  type Server,
} from './inventory'

const PROJECTS = [
  'RetroSpeedLab',
  'Datenwissenschaften',
  'sitari',
  'Remote Kompass',
  'Helderberg Remote',
  'teeam.me',
  'Owner tools',
  'Other',
] as const

export type Project = (typeof PROJECTS)[number]

const OTHER = 'Other'

const isDown = (monitor: Monitor) => monitorStatus(monitor) === 'failed'

// An app belongs to the first entry that is its name or a dash-separated prefix of it, so exact names come first.
const APP_PROJECTS: [string, Project][] = [
  ['retro-speedlab-coverage', 'Datenwissenschaften'],
  ['retro-speedlab-grafana', 'Owner tools'],
  ['retro-speedlab-lan', 'Owner tools'],
  ['retro-speedlab-tempo', 'Owner tools'],
  ['retro-speedlab-tools', 'Owner tools'],
  ['retro-speedlab', 'RetroSpeedLab'],
  ['datenwissenschaften', 'Datenwissenschaften'],
  ['sitari', 'sitari'],
  ['remote-kompass', 'Remote Kompass'],
  ['helderbergremote', 'Helderberg Remote'],
  ['books', 'teeam.me'],
  ['pricebuddy', 'teeam.me'],
  ['vault', 'Owner tools'],
  ['bugs', 'Owner tools'],
  ['tracking', 'Owner tools'],
  ['uptime', 'Owner tools'],
  ['finance-lan', 'Owner tools'],
]

const EXTERNAL_GROUPS: [string, string[]][] = [
  ['Platforms', ['Twitch', 'Discord', 'YouTube', 'Bluesky', 'Restream', 'StreamElements', 'Ko-fi', 'itch.io']],
  ['Infrastructure', ['GitHub', 'Dropbox', "Let's Encrypt", 'OBS host']],
  ['Registrars', ['Spaceship', 'GoDaddy']],
  ['AI providers', ['Anthropic', 'OpenRouter']],
]

export interface PlacedApp {
  app: App
  host: string
  monitors: Monitor[]
}

export interface ProjectGroup {
  project: Project
  running: PlacedApp[]
  stopped: PlacedApp[]
  down: number
  worstUptime: number | null
}

export interface ExternalGroup {
  name: string
  services: External[]
}

export function projectOf(name: string): Project {
  const entry = APP_PROJECTS.find(([prefix]) => name === prefix || name.startsWith(`${prefix}-`))
  return entry === undefined ? OTHER : entry[1]
}

const placed = (server: Server, app: App): PlacedApp => ({
  app,
  host: server.host,
  monitors: server.monitors.filter((monitor) => monitor.domain !== null && app.domains.includes(monitor.domain)),
})

function projectGroup(project: Project, apps: PlacedApp[]): ProjectGroup {
  const monitors = apps.flatMap((app) => app.monitors)
  const months = monitors.map((monitor) => monitor.month_percent)
  return {
    project,
    running: apps.filter(({ app }) => app.running),
    stopped: apps.filter(({ app }) => !app.running),
    down: monitors.filter(isDown).length,
    worstUptime: months.length ? Math.min(...months) : null,
  }
}

export function projectGroups(servers: Server[]): ProjectGroup[] {
  const apps = servers.flatMap((server) => server.apps.map((app) => placed(server, app)))
  return PROJECTS.map((project) => projectGroup(project, apps.filter(({ app }) => projectOf(app.name) === project))).filter(
    (group) => group.running.length + group.stopped.length > 0,
  )
}

export function groupSummary(group: ProjectGroup): string {
  const total = group.running.length + group.stopped.length
  const parts = [`${group.running.length}/${total} running`]
  if (group.down) parts.push(`${group.down} down`)
  if (group.worstUptime !== null) parts.push(`worst ${group.worstUptime.toFixed(2)} % 30 days`)
  return parts.join(' · ')
}

function kindOf(service: External): string {
  const entry = EXTERNAL_GROUPS.find(([, names]) => names.includes(service.name))
  return entry === undefined ? OTHER : entry[0]
}

export function externalGroups(services: External[]): ExternalGroup[] {
  return [...EXTERNAL_GROUPS.map(([name]) => name), OTHER]
    .map((name) => ({ name, services: services.filter((service) => kindOf(service) === name) }))
    .filter((group) => group.services.length > 0)
}

function serverAttention(server: Server): string[] {
  const down = server.monitors.filter(isDown).map(({ name }) => `${name} down`)
  const failing = server.system === null ? [] : systemFailures(server.system, server.apps)
  return [...down, ...failing].map((what) => `${serverName(server.host)} · ${what}`)
}

export function needsAttention(inventory: Inventory): string[] {
  const others = inventory.uptime === null ? [] : inventory.uptime.others
  return [
    ...inventory.servers.flatMap(serverAttention),
    ...others.filter(isDown).map(({ name }) => `Uptime Kuma · ${name} down`),
    ...inventory.external.filter(({ status }) => status === 'failed').map(({ name, detail }) => `${name} · ${detail}`),
  ]
}
