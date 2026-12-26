# First-Win Ignition — SPEC

**Slug:** `first-win-ignition`
**Branch:** `pkg/first-win-ignition` (worktree `C:/Users/adiel/wt-first-win-ignition`, cut from main tip #548)
**Opened:** 2026-12-17
**Type:** Activation (UX + backend + measurement)
**Status:** Plan Mode — no code until Adi says `approved, proceed`

---

## Problem (data-anchored, prod 2026-12-16, BUFF-native only, Lovable excluded)

Native activation funnel (74 BUFF-native families; Lovable legacy excluded per
`reference_lovable_legacy_segment`):

| Step | All native (74) | 90d cohort (14) |
|---|---|---|
| 1. family | 74 | 14 |
| 2. created child profile | 59 (80%) | 14 (100%) |
| 3. **completed ≥1 task (first win)** | **26 (35%)** | 9 (64%) |
| 4. ≥1 winning day ever | 15 | 2 |
| 5. active last 30d | 7 | 4 |
| 6. active last 7d | 3 | 0 |

**The single biggest drop is 2→3: 56% of families that set up a child never complete
one task.** Setup works; ignition doesn't. The 33 stalled families: **32/33 already have
tasks created** — it is NOT a "nothing to do" problem. The kid simply never completes a
first task (the parent→kid handoff never happens — shared device, no kid login, push
reachability ~5.5%).

### Platform split (the sharpest signal)
| | Android | Web |
|---|---|---|
| ignited | 21 | 5 |
| stalled | 14 | 19 |
| **ignite rate** | **60%** | **21%** |

Web ignites at **21%** vs Android **60%**, and web is a growing channel (web-organic
through 2026-12-14). Web kid-handoff is the weakest link. Not overload: ignited families
had MORE tasks (10–42) than stalled (~5).

Related memories: `project_activation_crisis_2026_07`, `project_kid_own_login_ignition`,
`project_kid_engagement_undeliverable_shared_device`, `feedback_kids_never_login`,
`feedback_family_tool_parent_always_involved`, `project_smart_join_link` (#301),
`project_web_to_native_cta` (#316), `project_onboarding_redesign_pkg` (#345).

---

## Capabilities & Bottlenecks

### What CC does
- Architect the backend + measurement: a first-win telemetry signal, the in-session
  co-completion hook, and the web→native branch wiring (reusing smart join link #301).
- Instrument the funnel so we can see first-win-in-session rate by platform.

### What Adi owns
- The UX and copy of the co-completion step (per `feedback_cc_is_architect`).
- Whether the step is mandatory or skippable; the celebration moment's feel.

### Bottlenecks / stop points
- Can't measure "kid vs parent completed" cleanly (`daily_progress.source` is thin;
  child `last_seen_at` is polluted by view-as-child). First-win = any completion in-session.
- Web kid-handoff ultimately needs the kid on a device; in-session co-completion on the
  parent's device is the platform-agnostic fallback that doesn't depend on kid login/push.

---

## Values Check (design-time; re-verify vs final UX)

### Pillar 1 — Intrinsic Motivation
1. Rewards the behavior? — the first win is a real completion, celebrated, not a hollow tap. ✅
2. No manipulative loop? — one genuine task, no fake urgency. ✅
3. The child's own action? — the kid does the task; co-completion, not parent-faking. ✅ (design must keep the kid as the actor)

### Pillar 2 — Positive Coaching
4. Coach not cop? — "do one together now" is encouragement, not enforcement. ✅
5. Failure-safe? — skippable; no penalty for not doing it in-session. ✅
6. No shame? — a stalled family is never scolded; the nudge is warm. ✅

### Pillar 3 — Independence-Building
7. Builds toward not needing the app? — ignition is the first rung of the coach→next loop. ✅
8. Parent as ally? — parent+kid together (the canonical win), not surveillance. ✅
9. Age-appropriate? — works for both modes (6–12 buddy, 13–18 dashboard). ✅ (design per mode)

---

## Goals
1. **In-session co-completion:** at the end of parent onboarding (child + tasks exist),
   offer "let's do the first one together now" → the kid completes ONE task → first win +
   BUDDY celebration, before the parent closes the app.
2. **Web — win first, then install (decided, Adi 2026-12-17):** on web, complete the first
   win ON web first (don't lose the family at the install wall), THEN offer native install /
   smart join link (#316/#301). Native is a retention bridge *after* ignition, not a gate
   before it.
3. **First-win telemetry:** emit + store a first-win event (platform, in-session vs later,
   time-to-first-win) so we can measure the fix.
4. **Fallback nudge (phase 2):** if no first-win within 48h, a warm parent prompt to do it
   together (email-first, since push reachability ~5.5%).

## Non-goals
- Retention beyond the first win (step 4→6) — a later package once ignition lifts.
- Kid-login/own-device auth redesign (`feedback_kids_never_login` — don't propose kid-login UX).
- Paid UA / ASO (separate; and an active parallel session is on ASO-HE).
- New task-generation logic (`project_onboarding_task_generation` — tasks already exist).

## Behavior Contract (Adi to shape UX)
- Trigger: parent onboarding complete AND ≥1 child AND ≥1 task AND 0 completions yet.
- Action: present co-completion step; on completion → write daily_progress (kid as actor),
  fire BUDDY win, stamp first-win telemetry.
- **Kid must be the actor (REQUIREMENT, Adi 2026-12-17):** the first win counts only if the
  CHILD taps it — on the parent's device or the kid's own. A fictitious / parent-faked tap
  is worthless. Design a warm "hand it to [kid]" handoff; no kid login required, but the flow
  must frame the kid as the one completing it (not a parent-only confirm button).
- **Skippable: YES (decided, Adi 2026-12-17).** No friction in onboarding. Skipping stamps
  "deferred" and arms the re-entry points below (NOT a dead end — see next section).
- Platform split (Parity rule): native = in-app co-completion. **Web = co-completion ON web
  to land the first win, THEN offer native install** (Adi 2026-12-17) — never gate the win
  behind install. Verify BOTH surfaces.

## 🚩 Ignition re-entry points (FLAGGED — Adi 2026-12-17, design open)
Because the onboarding step is skippable, the first-win moment MUST be re-offerable
elsewhere — ignition is a *state the family is in* (child + tasks, 0 completions), not a
one-shot onboarding screen. We need to decide WHERE to bring a stalled family back to "do
the first one together." Candidate surfaces (to flesh out with Adi):
- **Parent dashboard:** a gentle, persistent (not one-time) card while the family is in the
  stalled state — "Do [kid]'s first one together" → same co-completion flow.
- **Next-open re-prompt:** on the parent's next app open after a skip, re-surface warmly
  (frequency-capped, coach-not-cop, no shame).
- **48h email fallback** (already in Goals §4) — one re-entry channel (email, not push).
- **Child-side hook:** if the kid does open the app before any win, a first-task invite.
- Clears automatically the moment the first completion lands (state-driven, not a flag to
  manually dismiss).
This is the piece that makes "skippable" safe: friction-free onboarding + durable re-entry.
Open: which surfaces ship in v1, and the frequency cap / tone per surface.

## Measurement (definition of success)
- Primary: first-win rate (step 2→3) on the 90d native cohort, by platform.
- In-session first-win rate (new).
- Target to agree with Adi (e.g., web 21% → 40%+).

## Exit Deliverables
- SPEC / SPEC_SYNC / STATUS / TESTS under `docs/sessions/first-win-ignition/`.
- Telemetry + co-completion + web branch; Values Check vs final UX.
- Update `project_activation_crisis_2026_07` learnings; STATUS row; RELEASE_QUEUE on merge.
