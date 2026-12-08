import type { Locale } from '../i18n'

export const BOOK_URL = 'https://book.datenwissenschaften.com'
// The booking app enforces the same limits; the form says so before anything is sent.
export const MAX_NAME_CHARS = 100
export const MAX_MESSAGE_CHARS = 1000

export interface Offer {
  // The calendar's own time zone and the length of a call; the slots are UTC instants.
  zone: string
  minutes: number
  slots: string[]
}

export interface Details {
  start: string
  name: string
  email: string
  message: string
  locale: Locale
  zone: string
  // The honeypot: people never see it, so only a bot fills it in.
  website: string
}

export interface Booked {
  start: string
  end: string
  room: string
}

// Taken: the slot went to someone else or into the calendar meanwhile. Limited: too many tries from this address.
export type Refusal = 'taken' | 'limited' | 'invalid' | 'unreachable'

const REFUSALS: Record<number, Refusal> = { 400: 'invalid', 409: 'taken', 422: 'invalid', 429: 'limited' }

export async function offer(): Promise<Offer | null> {
  try {
    const response = await fetch(`${BOOK_URL}/api/slots`)
    return response.ok ? ((await response.json()) as Offer) : null
  } catch (error) {
    if (error instanceof TypeError) return null
    throw error
  }
}

export async function book(details: Details): Promise<Booked | Refusal> {
  try {
    const response = await fetch(`${BOOK_URL}/api/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(details),
    })
    if (response.ok) return (await response.json()) as Booked
    return REFUSALS[response.status] ?? 'unreachable'
  } catch (error) {
    if (error instanceof TypeError) return 'unreachable'
    throw error
  }
}

export interface Day {
  key: string
  starts: string[]
}

/** The slots grouped by the visitor's calendar day, in order. */
export function days(slots: string[], zone: string): Day[] {
  const dayOf = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' })
  const grouped = new Map<string, string[]>()
  for (const start of slots) {
    const key = dayOf.format(new Date(start))
    grouped.set(key, [...(grouped.get(key) ?? []), start])
  }
  return [...grouped].map(([key, starts]) => ({ key, starts }))
}

/** The visitor's IANA time zone and its current offset, as the browser reports them. */
export function visitorZone(locale: Locale): { zone: string; offset: string } {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  const parts = new Intl.DateTimeFormat(locale, { timeZone: zone, timeZoneName: 'shortOffset' }).formatToParts(new Date())
  return { zone, offset: parts.find((part) => part.type === 'timeZoneName')?.value ?? '' }
}
