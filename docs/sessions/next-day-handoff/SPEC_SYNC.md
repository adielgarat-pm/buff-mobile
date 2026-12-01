# SPEC_SYNC — pkg/next-day-handoff

Canonical docs to update, by phase (same commit as code).

| Phase | Doc | Update |
|---|---|---|
| C1 | `docs/BUFF_FLOWS.md` (if present) / journey anchor | Note the day-1 reminder now lands in View-as-Child, not a cold app-open. |
| C1 | `docs/INTEGRATION_LEARNINGS.md` | The cold-start hydration race + how preview entry is deferred (surprise-prone). |
| C2 | `docs/BUFF_GAP_ANALYSIS.md` | New `profiles.day1_reminder_window` column + scan behavior (propose to Adi; don't edit unilaterally). |
| C2 | `day1-reachability/STATUS.md` known-limitations | Mark "reminder fires at earliest task, not committed time" as resolved by this pkg. |
| all | `STATUS.md` (this folder) | Phase row: state, date, commit, tests, learnings link. |
| all | `docs/RELEASE_QUEUE.md` | Row per merge; per-surface delivery (web / server cron / Android OTA). |

Note: `BUFF_GAP_ANALYSIS.md`, `BUFF_DECISIONS_LOG.md`, `BUFF_VALUES.md` are Adi's — propose, don't self-edit.
