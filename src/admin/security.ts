import { whole } from './format'
import type { Status } from './inventory'

// The site's own nginx checks the owner's sign-in, then reads the evidence service server-side with its read token.
const SECURITY_URL = '/admin/api/security'

export type Freshness = 'fresh' | 'stale' | 'missing'

export interface HistoryEntry {
  date: string
  counts: Record<string, number>
}

export interface Evidence {
  category: string
  status: Freshness
  date?: string
  received_at?: string
  counts?: Record<string, number>
  summary?: string
  history: HistoryEntry[]
}

export interface Section<Row> {
  rows: Row[]
  error: string | null
}

export interface Monitor {
  group: string
  name: string
  up: boolean
  uptime: number
  ping: number | null
}

export interface Host {
  name: string
  status: string
  cpu: number | null
  memory: number | null
  disk: number | null
  uptime_seconds: number | null
  agent_version: string | null
  last_seen: string | null
  cores?: number | null
}

export interface Event {
  at: string
  kind: string
  detail: string
  client: string
}

export interface Report<Row> extends Section<Row> {
  received_at?: string
}

export interface Mamori {
  host: string
  received_at: string
  pending_updates: number
  security_updates: number
  reboot_required: boolean
  last_boot: string | null
  ufw: string
  fail2ban: string
  crowdsec: string
  mamori_version: string | null
}

export interface Peer {
  name: string
  endpoint: string | null
  allowed_ips: string
  latest_handshake: string | null
  received_bytes: number
  sent_bytes: number
}

export interface Tool {
  name: string
  url: string
  up: boolean
  code: number | null
  ms: number
}

export interface Deadline {
  subject: string
  kind: string
  date: string | null
  days: number | null
  status: Status
  note: string | null
}

export interface Totals {
  month: { hours: number; euros: number }
  year: { hours: number; euros: number }
  as_of: string
}

export interface Target {
  target: string
  kind: string
  category: string
  critical: number
  high: number
  // of those, the findings with a fix available; null when the scan does not say (hosts, uploads before the split)
  fixable?: { critical: number; high: number } | null
  scanned: string
}

export interface Targets extends Section<Target> {
  // how many targets have critical or high findings, per kind (image, host)
  affected: { critical: Record<string, number>; high: Record<string, number> }
}

export interface WazuhRule {
  id: string
  description: string
  level: number
  count: number
  // agent name: alerts of this rule; older security services send none
  agents?: Record<string, number>
}

// The last 24 hours of Wazuh alerts at level 7 and above (rows: the top 10 rules) and each agent's state.
export interface Wazuh extends Section<WazuhRule> {
  received_at?: string
  since?: string
  total?: number
  by_level?: Record<string, number>
  by_agent?: Record<string, number>
  agents: Section<{ name: string; status: string }>
}

// ISO 27001/27701 certification scope C (consulting, client data), chosen by the security service's allow-list.
export interface IsoDevice {
  device: string
  agent: string
  // a Wazuh agent state, or "not enrolled" while the device has no agent
  status: string
  alerts: number | null
  by_level: Record<string, number> | null
  sca: { name: string; score: number; pass: number; fail: number; end_scan: string } | null
}

export interface Iso {
  devices: Section<IsoDevice>
  wazuh: Section<WazuhRule> & { total?: number; by_level?: Record<string, number>; since?: string; received_at?: string }
  vaultwarden: {
    uptime: { name: string; domain: string | null; status: string; day_percent: number; month_percent: number } | null
    backup: Evidence | null
    image: Section<{ name: string; counts: Record<string, number>; fixable?: Record<string, number> | null; date: string }>
    host: Mamori | null
  }
  findings: { critical: number; high: number }
  evidence: Evidence[]
  deadlines: Section<{ subject: string; date: string; days: number; status: 'ok' | 'failed' | 'unknown' }>
  tooling: { ok: boolean; problems: string[] }
}

export interface Overview {
  today: string
  evidence: Evidence[]
  uptime: Section<Monitor>
  hosts: Report<Host>
  alerts: Section<Record<string, unknown>>
  events: Event[]
  company: {
    findings: Record<string, number>
    targets: Targets
    isms: Section<Record<string, unknown>>
    business: Section<Totals>
    bookings: Section<Record<string, unknown>>
    tools: Section<Tool>
    calendar: Section<Deadline>
    wazuh: Wazuh
  }
  servers: {
    mamori: Section<Mamori>
    wireguard: Report<Peer>
    dns: Section<{ queries: number; blocked: number; percent: number }>
  }
  // stopped_on_purpose: app names from the security service's configuration
  projects: { github: Section<Record<string, unknown>>; stopped_on_purpose: string[] }
  iso: Iso
}

const FRESHNESS: Record<Freshness, Status> = { fresh: 'ok', stale: 'failed', missing: 'unknown' }

export async function fetchSecurity(): Promise<Overview> {
  const response = await fetch(SECURITY_URL, { credentials: 'same-origin', cache: 'no-store' })
  if (!response.ok) throw new Error(`The security overview answered ${response.status}`)
  return (await response.json()) as Overview
}

export const evidenceStatus = (freshness: Freshness): Status => FRESHNESS[freshness]

export interface FixSplit {
  withFix: number
  withoutFix: number
}

/** Critical and high findings with a fix available and without one yet, added up over the rows; null unless every
 * row says which of its findings have a fix. */
export function fixSplit(
  rows: { critical: number; high: number; fixable?: { critical?: number; high?: number } | null }[],
): FixSplit | null {
  if (!rows.length || rows.some((row) => !row.fixable)) return null
  const sum = (count: (row: (typeof rows)[number]) => number) => rows.reduce((total, row) => total + count(row), 0)
  const withFix = sum((row) => (row.fixable?.critical ?? 0) + (row.fixable?.high ?? 0))
  return { withFix, withoutFix: sum((row) => row.critical + row.high) - withFix }
}

/** "4 with a fix, 5 without a fix yet": in words, never in colour alone. */
export const fixText = ({ withFix, withoutFix }: FixSplit) => `${whole(withFix)} with a fix, ${whole(withoutFix)} without a fix yet`
