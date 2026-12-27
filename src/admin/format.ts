// How the admin pages write times, sizes, shares and names: local, short, one unit, plain words.

export const UPTIME_TARGET = 99.9
// Any critical finding is a warning; high findings only when there are more than this.
export const HIGH_FINDINGS_THRESHOLD = 1
const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

const dateTime = (timeZone: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone })

/** "26 Dec, 03:00" in the viewer's time zone. */
export const localTime = (iso: string, timeZone: string) => dateTime(timeZone).format(new Date(iso))

/** "1 Dec 2027": for deadlines, which can be next year. */
export const localDate = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone }).format(new Date(iso))

/** "just now", "5 min ago", "2 h ago", "3 d ago". */
export function ago(iso: string, now: Date): string {
  const passed = now.getTime() - new Date(iso).getTime()
  if (passed < MINUTE) return 'just now'
  if (passed < HOUR) return `${Math.floor(passed / MINUTE)} min ago`
  if (passed < 2 * DAY) return `${Math.floor(passed / HOUR)} h ago`
  return `${Math.floor(passed / DAY)} d ago`
}

export const minutesSince = (iso: string, now: Date) => (now.getTime() - new Date(iso).getTime()) / MINUTE

/** Decimal megabytes and gigabytes with one decimal. */
export const bytes = (value: number) => (value >= 1e9 ? `${(value / 1e9).toFixed(1)} GB` : `${(value / 1e6).toFixed(1)} MB`)

export const percent = (value: number | null | undefined) =>
  value === null || value === undefined ? '–' : `${value.toFixed(1)} %`

/** The 30-day uptime with one decimal; today's figure only when it is below target. */
export const uptimeLabel = (month: number, day: number) =>
  day < UPTIME_TARGET ? `${month.toFixed(1)} % · today ${day.toFixed(1)} %` : `${month.toFixed(1)} %`

export const duration = (seconds: number) =>
  seconds >= 86400 ? `${Math.floor(seconds / 86400)} d` : `${Math.floor(seconds / 3600)} h`

export const whole = (value: number) => value.toLocaleString('en-GB')

export const sentenceCase = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

// Common system timers and jobs in plain words; anything else is its name without the suffix, in words.
const JOBS: Record<string, string> = {
  'apt-daily-upgrade': 'Automatic updates',
  'apt-daily': 'Package lists',
  'unattended-upgrades': 'Automatic updates',
  certbot: 'Certificate renewal',
  logrotate: 'Log rotation',
  'dokku-retire': 'Old container cleanup',
  'docker-builder-prune': 'Docker build cache cleanup',
  fstrim: 'Disk trim',
  'man-db': 'Manual page index',
  e2scrub_all: 'Filesystem scrub',
  'e2scrub_all.timer': 'Filesystem scrub',
  'systemd-tmpfiles-clean': 'Temporary files cleanup',
  sysstat: 'System statistics',
  'sysstat-collect': 'System statistics',
  'sysstat-summary': 'System statistics summary',
}

export function jobLabel(raw: string): string {
  const name = raw.replace(/\.(timer|service|sh|py)$/, '')
  return JOBS[name] ?? sentenceCase(name.replace(/[-_]+/g, ' '))
}

const RULE_HOSTS = 3

/** A Wazuh rule's agents, busiest first: the top three with their alerts, then how many more. */
export function ruleHosts(agents: Record<string, number> | undefined): string {
  const sorted = Object.entries(agents ?? {}).sort(([, a], [, b]) => b - a)
  if (!sorted.length) return '–'
  const named = sorted.slice(0, RULE_HOSTS).map(([name, count]) => `${name} ${count}`).join(', ')
  return sorted.length > RULE_HOSTS ? `${named} +${sorted.length - RULE_HOSTS}` : named
}
