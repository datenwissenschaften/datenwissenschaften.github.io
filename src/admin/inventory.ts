// The servers come from the RetroSpeedLab API, proxied same-origin behind the owner's sign-in.
export const ADMIN_PATH = '/en/admin'
const INVENTORY_URL = '/admin/api/inventory'
const MIB = 1024 ** 2
const GIB = 1024 ** 3

export interface App {
  name: string
  running: boolean
  processes: number
  cpu_percent: number
  memory_bytes: number
  domains: string[]
}

export interface Server {
  host: string
  role: string
  online: boolean
  reported_at: string | null
  apps: App[]
}

export async function fetchInventory(): Promise<Server[]> {
  const response = await fetch(INVENTORY_URL, { credentials: 'same-origin', cache: 'no-store' })
  if (!response.ok) throw new Error(`The inventory answered ${response.status}`)
  return (await response.json()) as Server[]
}

export const serverName = (host: string) => `${host.charAt(0).toUpperCase()}${host.slice(1)}`

export function serverStatus(server: Server, timeZone: string): string {
  if (server.online) return 'Online'
  if (server.reported_at === null) return 'No report yet'
  const since = new Date(server.reported_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone })
  return `Off since ${since}`
}

export const memory = (bytes: number) =>
  bytes >= GIB ? `${(bytes / GIB).toFixed(1)} GiB` : `${Math.round(bytes / MIB)} MiB`
