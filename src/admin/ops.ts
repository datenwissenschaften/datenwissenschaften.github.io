// Building blocks of the admin dashboard: table sorting, keyboard tabs and the overall status.
import type { Status } from './inventory'

export type Direction = 'asc' | 'desc'

export interface Sort {
  key: string
  direction: Direction
}

export type Cell = string | number | null

// Problems first: ascending by status puts failures on top and things stopped on purpose last.
export const STATUS_RANK: Record<Status, number> = { failed: 0, warn: 1, unknown: 2, ok: 3, off: 4 }
const STATUS_KEY = 'status'
const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })

function value(row: object, key: string): Cell {
  const cell = (row as Record<string, unknown>)[key]
  if (key === STATUS_KEY && typeof cell === 'string' && cell in STATUS_RANK) return STATUS_RANK[cell as Status]
  return typeof cell === 'number' || typeof cell === 'string' ? cell : null
}

/** A stable sort on one column; missing values stay last in both directions. */
export function sortRows<T extends object>(rows: T[], { key, direction }: Sort): T[] {
  const sign = direction === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => {
    const [x, y] = [value(a, key), value(b, key)]
    if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1
    if (typeof x === 'number' && typeof y === 'number') return sign * (x - y)
    return sign * collator.compare(String(x), String(y))
  })
}

/** A new column starts with the largest numbers or A to Z; choosing it again reverses it. */
export function chooseSort(current: Sort, key: string, numeric: boolean): Sort {
  if (current.key === key) return { key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
  return { key, direction: numeric ? 'desc' : 'asc' }
}

const MOVES: Record<string, (index: number, count: number) => number> = {
  ArrowRight: (index, count) => (index + 1) % count,
  ArrowLeft: (index, count) => (index - 1 + count) % count,
  Home: () => 0,
  End: (_index, count) => count - 1,
}

/** The tab that gets focus after a key press (WAI-ARIA tabs pattern); other keys leave it. */
export const tabAfter = (index: number, key: string, count: number) => MOVES[key]?.(index, count) ?? index

export function tabFromHash(hash: string, ids: string[]): number {
  const index = ids.indexOf(hash.replace(/^#/, ''))
  return index === -1 ? 0 : index
}

const counted = (count: number, word: string) => (count ? [`${count} ${word}${count === 1 ? '' : 's'}`] : [])

/** Issues first, then warnings: "1 issue, 2 warnings" is failed, "2 warnings" alone is warn. */
export function overall(attention: Attention[]): { label: string; status: Status } {
  if (attention.length === 0) return { label: 'OK', status: 'ok' }
  const warnings = attention.filter((item) => item.status === 'warn').length
  const failed = attention.length - warnings
  return { label: [...counted(failed, 'issue'), ...counted(warnings, 'warning')].join(', '), status: failed ? 'failed' : 'warn' }
}

export interface Attention {
  text: string
  href?: string
  // an issue unless it says warn
  status?: 'warn'
}

export interface KeyNumber {
  label: string
  value: string
  status?: Status
}

export interface Tab {
  id: string
  label: string
  count?: number
}

export interface Column<Row> {
  key: string
  label: string
  numeric?: boolean
  // 1 always shows; 2 hides below 900 px; 3 hides below 620 px
  priority?: 1 | 2 | 3
  // one line, cut with an ellipsis; the full text is the tooltip
  nowrap?: boolean
  width?: 'num' | 'time' | 'short'
  format?: (row: Row) => string
  hint?: (row: Row) => string
}

/** A column is hidden when no row has anything to show in it; the status column always shows. */
export function visibleColumns<Row>(columns: Column<Row>[], rows: Row[]): Column<Row>[] {
  const empty = (text: string) => text === '' || text === '–'
  return columns.filter(
    (column) =>
      column.key === 'status' ||
      rows.some((row) => {
        const raw = (row as Record<string, unknown>)[column.key]
        return !empty(column.format ? column.format(row) : raw === null || raw === undefined ? '' : String(raw))
      }),
  )
}
