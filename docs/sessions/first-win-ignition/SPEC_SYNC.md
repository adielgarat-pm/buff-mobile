# First-Win Ignition — Spec Sync

> Canonical docs this package touches, mapped to the phase that touches each.
> Adi-owned docs (GAP_ANALYSIS, DECISIONS_LOG, VALUES) are **proposed**, never edited unilaterally.

## Docs touched

| Doc | Phase(s) | Nature of change |
|---|---|---|
| `docs/sessions/first-win-ignition/SPEC.md` | 0 | This package's target state + Behavior Contract. |
| `docs/sessions/first-win-ignition/STATUS.md` | all | Phase status rows. |
| `docs/INTEGRATION_LEARNINGS.md` | exit | Append the activation-funnel finding (native 59→26; web 21% vs android 60%) + whatever the build surprises us with. |
| `docs/BUFF_GAP_ANALYSIS.md` | exit | **PROPOSE to Adi:** add "first-win ignition (parent→kid handoff)" as the measured activation gap. Do not edit unilaterally. |
| `docs/BUFF_DECISIONS_LOG.md` | exit | **PROPOSE to Adi:** a D-entry for the in-session co-completion decision + the Lovable-segment rule. |
| `docs/RELEASE_QUEUE.md` | **at merge** | One Queued row (feat) when the branch merges to `main`. Not pre-merge. |

## Not touched (deliberately)
- `BUFF_VALUES.md` — values applied, not changed.
- Store listing / messaging docs (`BUFF_MESSAGING.md`, `STORE_LISTING_DRAFT.md`) — an active
  parallel session (`pkg/parent-coach-push`, `claude/play-aso-he`) owns these. Stay clear.
- Task-generation (`onboarding_task_generation`) and kid-login/auth — out of scope (SPEC §Non-goals).
