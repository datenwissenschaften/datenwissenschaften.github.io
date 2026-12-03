import type { AltchaWidgetElement } from 'altcha'
import type { Locale } from '../i18n'

export const ASK_URL = 'https://ask.datenwissenschaften.com'
export const CHALLENGE_URL = `${ASK_URL}/api/challenge`
// The ask app refuses longer questions too; the window says so before anything is sent.
export const MAX_QUESTION_CHARS = 300
const FORBIDDEN = 403

export type Outcome =
  | 'answered'
  | 'cached'
  | 'invalid'
  | 'rate_limited'
  | 'network_limited'
  | 'burst'
  | 'hour_budget'
  | 'budget'
  | 'unavailable'

export interface Link {
  title: string
  url: string
}

export interface Reply {
  text: string
  outcome: Outcome
  language: Locale
  pages: Link[]
  book_call: Link | null
}

// The page's own failures: the browser's proof of work did not pass, or the ask app was unreachable.
export type Failure = 'unproven' | 'unreachable'

export interface Exchange {
  question: string
  reply: Reply | Failure | null
}

export function askable(question: string): boolean {
  const text = question.trim()
  return text.length > 0 && text.length <= MAX_QUESTION_CHARS
}

// A solution the ask app accepts once; the widget fetches a new challenge after each reset.
async function proofOf(widget: AltchaWidgetElement): Promise<string | null> {
  widget.reset()
  const solved = await widget.verify()
  return solved === null ? null : solved.payload
}

export async function ask(question: string, locale: Locale, widget: AltchaWidgetElement): Promise<Reply | Failure> {
  const altcha = await proofOf(widget)
  if (altcha === null) return 'unproven'
  try {
    const response = await fetch(`${ASK_URL}/api/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: question.trim(), locale, altcha }),
    })
    if (response.status === FORBIDDEN) return 'unproven'
    if (!response.ok) return 'unreachable'
    return (await response.json()) as Reply
  } catch (error) {
    if (error instanceof TypeError) return 'unreachable'
    throw error
  }
}
