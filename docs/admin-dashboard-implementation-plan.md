# Admin dashboard: implementation plan

The owner's admin area becomes a calm, dense ops dashboard in the site's design system: four pages instead of
one long inventory page.

## Decisions

- Pages: `/en/admin` (what needs attention, links), `/en/admin/company` (outside services),
  `/en/admin/projects` (apps by project) and `/en/admin/servers` (hosts, jobs, uptime checks).
- English only: the sign-in in front of the admin area covers `/en/admin`; there are no `/de` admin pages.
- Every page starts with a generated summary (two to four plain sentences, problems first) and one status strip
  (overall state, key numbers, the issues as links). The summary is deterministic, written from the data.
- Building blocks in `src/components/ops/`: a sortable table (status dot, tabular numbers, one-line cells with a
  tooltip, low-priority columns give way on narrow screens, empty columns hidden), the status strip, sections,
  keyboard tabs.
- All figures come from one mapping, `src/admin/dashboard.ts`, with `src/admin/format.ts` for local times,
  short ages, decimal MB/GB, one-decimal percentages and plain job names. CPU is shown as a share of its host.
  An app that runs on two hosts is one row.
- Data: the inventory (`/admin/api/inventory`) only, behind the owner's sign-in. The security overview and its
  online portal are gone (December 2026); a local desktop app shows the security evidence instead.
- Some apps are stopped on purpose. Which ones is configuration, not code, so this repo holds no such list: the
  inventory API marks them with `stopped_on_purpose` on the app. They are greyed, read "Stopped on purpose" and
  count neither as issues nor in "apps running".
- No decorative grid and no chat launcher on admin pages.

## Checks

- Gherkin scenarios (vitest-cucumber): `ops-kit.feature` (sorting, tabs, strip), `dashboard.feature` (mappings
  and the summary for all healthy, one problem, several problems).
- `npm run check:admin` renders the four pages with the neutral fixtures in `src/admin/__fixtures__/` in a real
  browser at 1440 and 390 px, light and dark, and checks the type scale, no text below 12 px, tabular numbers,
  one-line cells, equal number columns, AA contrast and no sideways scroll. CI runs it after the build.

## Open items

- The inventory API (retro-speedlab-suite, `backend/hosts/inventory.py`) does not send `stopped_on_purpose` yet;
  until it does, such apps count as stopped by accident.
- The screenshots go to the owner before the merge.
