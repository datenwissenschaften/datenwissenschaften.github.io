# Admin: findings with a fix and without one yet

Part of a change across three pieces; the contract and the rollout order are in security-portal's
`docs/fix-available-implementation-plan.md` (Martin, 2026-12-28).

- The security service's `/api/overview` adds `fixable` to `company.targets.rows[]` (`{critical, high}`) and to
  `iso.vaultwarden.image.rows[]`; `null` or missing when the scan does not say (hosts, uploads before the split).
- `fixSplit(rows)` in `src/admin/security.ts` adds up critical and high findings with and without a fix; `null`
  unless every row reports `fixable`. `fixText` writes it in words: "4 with a fix, 5 without a fix yet".
- Servers page, "Most affected": columns "With fix" and "No fix yet"; "–" (read out as "unknown") per row without
  data, and the columns hide while no row has any. Company page, Vaultwarden: the image line ends with the split.
- Acceptance: `security-admin.feature` (split adds up, unknown when a row lacks it, rows from before the split
  still load); the admin layout check renders the new columns from the fixture.
- Deploy after the security service and kamado's uploader; until then the new columns stay hidden.
