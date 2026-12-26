# Admin dashboard: implementation plan

The owner's admin area becomes a calm, dense ops dashboard in the site's design system: four pages instead of
one long inventory page.

## Decisions

- Pages: `/en/admin` (what needs attention, links), `/en/admin/company` (security evidence, business totals,
  company tools, compliance calendar, evidence log), `/en/admin/projects` (apps by project) and
  `/en/admin/servers` (hosts, updates and protection, jobs, uptime checks, network).
- English only: the sign-in in front of the admin area covers `/en/admin`; there are no `/de` admin pages.
- Every page starts with a generated summary (two to four plain sentences, problems first) and one status strip
  (overall state, key numbers, the issues as links). The summary is deterministic, written from the data.
- Building blocks in `src/components/ops/`: a sortable table (status dot, tabular numbers, one-line cells with a
  tooltip, low-priority columns give way on narrow screens, empty columns hidden), the status strip, sections
  with an "as of" time, slots for sources that are not connected, keyboard tabs.
- All figures come from one mapping, `src/admin/dashboard.ts`, with `src/admin/format.ts` for local times,
  short ages, decimal MB/GB, one-decimal percentages and plain job names. CPU is shown as a share of its host.
  An app that runs on two hosts is one row.
- Data: the inventory (`/admin/api/inventory`) and the security overview (`/admin/api/security`), both behind the
  owner's sign-in and read server-side.
- No decorative grid and no chat launcher on admin pages.

## Checks

- Gherkin scenarios (vitest-cucumber): `ops-kit.feature` (sorting, tabs, strip), `dashboard.feature` (mappings
  and the summary for all healthy, one problem, several problems), `security-admin.feature`.
- `npm run check:admin` renders the four pages with the neutral fixtures in `src/admin/__fixtures__/` in a real
  browser at 1440 and 390 px, light and dark, and checks the type scale, no text below 12 px, tabular numbers,
  one-line cells, equal number columns, AA contrast and no sideways scroll. CI runs it after the build.

## Open items

- The screenshots go to the owner before the merge.
