import MarkdownIt from 'markdown-it'
import type { Status } from './inventory'

// The site's own nginx checks the owner's sign-in, then reads the evidence service server-side with its read token.
const SECURITY_URL = '/admin/api/security'
const markdown = new MarkdownIt({ html: false, linkify: false })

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
  load: number | null
  uptime_days: number
}

export interface Event {
  at: string
  kind: string
  detail: string
  client: string
}

export interface Overview {
  today: string
  evidence: Evidence[]
  uptime: Section<Monitor>
  hosts: Section<Host>
  alerts: Section<Record<string, unknown>>
  events: Event[]
}

const FRESHNESS: Record<Freshness, Status> = { fresh: 'ok', stale: 'failed', missing: 'unknown' }

export async function fetchSecurity(): Promise<Overview> {
  const response = await fetch(SECURITY_URL, { credentials: 'same-origin', cache: 'no-store' })
  if (!response.ok) throw new Error(`The security overview answered ${response.status}`)
  return (await response.json()) as Overview
}

export const evidenceStatus = (freshness: Freshness): Status => FRESHNESS[freshness]

export const severities = (history: HistoryEntry[]) =>
  [...new Set(history.flatMap((entry) => Object.keys(entry.counts)))].sort()

/** markdown-it with HTML off escapes any raw HTML in a scan summary. */
export const summaryHtml = (summary: string) => markdown.render(summary)

export const percent = (value: number | null) => (value === null ? '–' : `${value.toFixed(1)}%`)

export const countsLine = (counts: Record<string, number>) =>
  Object.entries(counts)
    .map(([name, count]) => `${name} ${count}`)
    .join(' · ')
