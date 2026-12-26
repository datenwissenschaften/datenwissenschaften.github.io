# Admin pages: apps stopped on purpose, and findings that never read OK

Two fixes for the admin pages (Martin, 2026-12-27).

## Decisions

- Some apps are stopped on purpose. Which ones is configuration, not code: the security service's
  `STOPPED_ON_PURPOSE` setting, returned in the overview as `projects.stopped_on_purpose`. The inventory backend
  reads neither the site's config nor the security service, so the overview, which the pages already read, is
  the one place for it. This repo holds no app names of the live estate.
- A critical finding, or more high findings than `HIGH_FINDINGS_THRESHOLD` (in `src/admin/format.ts`, default 1),
  puts the page in a warning state. A warning is not an issue: the strip says "1 warning" in amber, and failures
  still come first.
- Target names (images, hosts) only come from live data behind the owner's sign-in; fixtures and tests use
  neutral names.

## Design

- `Status` gains `warn`, sorted between `failed` and `unknown`; an attention item carries its own status.
- `appRows`: an app that is not running and is listed as stopped on purpose has status `off`. Such rows are
  greyed, read "Stopped on purpose" in a Note column, and count neither as issues nor in "apps running":
  "44 of 44 apps active, 6 stopped on purpose."
- Findings: `company.targets` of the overview (the security service's 10 most affected targets, with how many
  images and hosts have critical and high findings) gives the sentence "202 critical findings in 18 images and
  4 hosts; most in X, Y and Z." It is a warning on the Company page and the overview. The Company page gets a
  compact "Most affected" table: target, critical, high, last scan.

## Acceptance (Gherkin, `src/admin/__tests__/dashboard.feature`, `ops-kit.feature`)

- Apps stopped on purpose are no issues and not counted as running; one stopped by accident still is.
- Critical findings give a warning that names where they are; high findings warn above the threshold.
- The status strip counts warnings apart from issues.

## Checks

`npm test`, `npm run lint`, `npm run build` (vue-tsc), `npm run check:seo`, `npm run check:admin`, the pinned
gitleaks scan before each push; screenshots at 1440 px in light and dark from the fixtures.
