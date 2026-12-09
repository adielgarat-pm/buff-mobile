# Parent Task Consolidation (Way-1) — Status

> Lightweight record — this work was approved directly in chat (Adi, 2026-12-07),
> not via a package SPEC. Way-2 (the real multi-date model) is tracked as a FLAG.

## Phases

| פאזה | מצב | תאריך | Commit | Tests | Learnings entry |
|---|---|---|---|---|---|
| 1 — Folding helper + date-range (pure) | _passed_ | 2026-12-07 | `f777397` | jest 11/11 (parentTaskGrouping) ✓ | IN-2026-12-07-01 |
| 2 — Wire into ParentTasksScreen + i18n | _passed_ | 2026-12-07 | (this) | tsc ✓; jest 1468/1469 (1 skipped) ✓; parent-screen suites 3/3 ✓ | IN-2026-12-07-01 |
| 3 — Exit deliverables (STATUS + FLAG) | _passed_ | 2026-12-07 | (this) | — | IN-2026-12-07-01 |

## What shipped (Way-1 — display only)

- `src/lib/parentTaskGrouping.ts` — `buildParentTaskRows` folds repeated one-time
  (dated) tasks of the same identity (title+time+credits+category) into one row;
  `formatDueDateRanges` compacts dates into ranges ("6–12/12, 16–21/12").
- `src/screens/parent/ParentTasksScreen.tsx` — a folded series renders as one
  header card with a date summary; tapping expands the individual dated
  occurrences (each still opens its own editor). Recurring / single dated tasks
  are unchanged. No "delete whole series" (per-occurrence delete only). Copy-to-
  child hidden on a folded header.
- A standalone one-time (dated) task now shows its own date too, so same-time
  rows (e.g. the 08:00 exams) stay distinct. (Adi approved 2026-12-09.)
- i18n: `parentTasks.seriesDates`, `parentTasks.seriesA11y` (he + en). Copy
  approved by Adi in chat 2026-12-07.

**Data untouched** — one row per date remains; the child engine reads it exactly
as before. Platform Parity: pure JS/display, valid on Android + Web.

## Values Check (3 pillars)

- **Intrinsic Motivation** — neutral: no change to rewards/economy.
- **Positive Coaching** — neutral: no copy/tone change to child-facing surfaces.
- **Independence-Building** — neutral for the child; reduces parent cognitive load
  (a wall of identical rows → one legible card), which supports calm routine-setting.
- No pillar regressed. ✓

## Open / follow-ups

- **Way-2 (FLAG IN-2026-12-07-01):** real multi-date task model. Scoped to teens package.
- **Hat-4 (device):** Adi to eyeball the folded card + expand/collapse on the
  Android emulator and on Web.

## Closeout — production data op (traceability)

At Adi's explicit request (2026-12-07), **2** genuinely old learning tasks for
Itay (`assigned_to` `55c2300c-…`) were hard-deleted from `buff-production`
(created 2026-09-05, 2026-09-17). The large "duplicate"-looking set (created
2026-12-06) was found to be a legitimate dated study plan and was **not** touched.
