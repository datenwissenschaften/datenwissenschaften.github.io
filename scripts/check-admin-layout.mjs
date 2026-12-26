// Renders the built admin pages with the neutral fixtures and checks the layout in a real browser:
// the type scale, no text below 12 px, tabular numbers, one-line cells, equal number columns, AA contrast and
// no horizontal scroll at phone width, in light and dark. `--screenshots <dir>` also saves each page.
// Needs `npm run build` first. PW_CHANNEL=msedge uses an installed Edge instead of Playwright's Chromium.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { preview } from 'vite'

const PAGES = (process.env.ADMIN_PAGES ?? 'admin,admin/company,admin/projects,admin/servers').split(',')
const WIDTHS = [1440, 390]
const SCHEMES = ['light', 'dark']
const NOW = new Date('2026-12-26T09:00:00Z')
const fixture = (name) => readFileSync(new URL(`../src/admin/__fixtures__/${name}.json`, import.meta.url), 'utf8')
const API = { '/admin/api/inventory': fixture('inventory'), '/admin/api/security': fixture('overview') }
const at = process.argv.indexOf('--screenshots')
const shots = at === -1 ? null : process.argv[at + 1]
const layoutChecks = !process.argv.includes('--no-checks')

// Runs in the page: every measurement the checks need.
function measure() {
  const px = (element) => parseFloat(getComputedStyle(element).fontSize)
  const channel = (value) => {
    const c = value / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  const rgba = (text) => (text.match(/[\d.]+/g) ?? []).map(Number)
  const luminance = ([r, g, b]) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
  const background = (element) => {
    for (let node = element; node; node = node.parentElement) {
      const [r, g, b, a = 1] = rgba(getComputedStyle(node).backgroundColor)
      if (a > 0.5) return [r, g, b]
    }
    return rgba(getComputedStyle(document.body).backgroundColor)
  }
  const texts = [...document.querySelectorAll('main *')].filter((element) => {
    const style = getComputedStyle(element)
    const own = [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim())
    return own && style.display !== 'none' && style.visibility !== 'hidden' && element.getClientRects().length
  })
  const contrast = texts.map((element) => {
    const [fg, bg] = [luminance(rgba(getComputedStyle(element).color)), luminance(background(element))]
    const ratio = (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)
    return { text: element.textContent.trim().slice(0, 40), ratio: Math.round(ratio * 100) / 100 }
  })
  const oneLine = [...document.querySelectorAll('main .ops-num, main .ops-nowrap')].filter((cell) => cell.getClientRects().length)
  const widths = {}
  for (const table of document.querySelectorAll('main .ops-table table')) {
    if (!table.getClientRects().length) continue
    for (const th of [...table.querySelectorAll('th.ops-num')].filter((cell) => cell.getClientRects().length)) {
      const kind = [...th.classList].find((name) => name.startsWith('ops-w-')) ?? 'ops-num'
      ;(widths[kind] ??= []).push(Math.round(th.getBoundingClientRect().width))
    }
  }
  return {
    title: document.querySelector('main h1') ? px(document.querySelector('main h1')) : null,
    sections: [...document.querySelectorAll('main h2')].map(px),
    cells: [...document.querySelectorAll('main td')].filter((td) => td.getClientRects().length).map(px),
    smallest: Math.min(...texts.map(px)),
    smallText: texts.filter((element) => px(element) < 12).map((element) => element.textContent.trim().slice(0, 40)),
    tabular: oneLine.filter((cell) => cell.classList.contains('ops-num'))
      .every((cell) => getComputedStyle(cell).fontVariantNumeric.includes('tabular-nums')),
    wrapped: oneLine
      .filter((cell) => getComputedStyle(cell).whiteSpace !== 'nowrap' || (cell.scrollWidth > cell.clientWidth + 1 && !cell.title))
      .map((cell) => cell.textContent.trim().slice(0, 40)),
    lowContrast: contrast.filter(({ ratio }) => ratio < 4.5),
    widths,
    overflow: document.documentElement.scrollWidth - window.innerWidth,
  }
}

function check(page, width, found) {
  const where = `${page} at ${width} px`
  assert(found.title && Math.abs(found.title - 24) < 0.6, `${where}: the title is ${found.title} px, not 24`)
  for (const size of found.sections) assert(size >= 16 && size <= 18, `${where}: a section heading is ${size} px`)
  for (const size of found.cells) assert(size >= 13 && size <= 15, `${where}: a table cell is ${size} px`)
  assert.deepEqual(found.smallText, [], `${where}: text below 12 px`)
  assert(found.tabular, `${where}: a number cell lacks tabular figures`)
  assert.deepEqual(found.wrapped, [], `${where}: one-line cells wrap or clip without a tooltip`)
  assert.deepEqual(found.lowContrast, [], `${where}: text below AA contrast`)
  for (const [kind, list] of Object.entries(found.widths)) {
    assert(Math.max(...list) - Math.min(...list) <= 1, `${where}: ${kind} columns differ in width: ${list}`)
  }
  assert(found.overflow <= 0, `${where}: the page scrolls sideways by ${found.overflow} px`)
}

const server = await preview({ preview: { port: 4179, strictPort: true }, logLevel: 'silent' })
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {})
const failures = []
try {
  if (shots) mkdirSync(shots, { recursive: true })
  for (const scheme of SCHEMES) {
    for (const width of WIDTHS) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        colorScheme: scheme,
        timezoneId: 'Europe/Berlin',
        locale: 'en-GB',
      })
      await context.route('**/admin/api/*', (route) => {
        const body = API[new URL(route.request().url()).pathname]
        return body ? route.fulfill({ contentType: 'application/json', body }) : route.fulfill({ status: 404 })
      })
      const page = await context.newPage()
      await page.clock.setFixedTime(NOW)
      for (const path of PAGES) {
        await page.goto(`http://localhost:4179/en/${path}/`)
        await page.waitForSelector('[data-loaded="true"], .admin-servers', { timeout: 10_000 })
        if (shots) {
          const name = `${path.replaceAll('/', '-')}-${width}-${scheme}.png`
          await page.screenshot({ path: join(shots, name), fullPage: true })
        }
        if (!layoutChecks) continue
        try {
          check(`/en/${path} (${scheme})`, width, await page.evaluate(measure))
        } catch (error) {
          failures.push(error.message)
        }
      }
      await context.close()
    }
  }
} finally {
  await browser.close()
  server.httpServer.close()
}
if (failures.length) {
  console.error(failures.join('\n'))
  process.exit(1)
}
console.log(`Admin layout checks passed for ${PAGES.length} pages, ${WIDTHS.length} widths, ${SCHEMES.length} schemes.`)
