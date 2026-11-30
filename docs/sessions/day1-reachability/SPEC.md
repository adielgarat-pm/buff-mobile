# SPEC — pkg/day1-reachability

> **Status:** DRAFT for Adi. No code until `approved, proceed`.
> **Author:** Claude Code, 2026-11-29
> **Slug:** `day1-reachability`
> **Branch:** `pkg/day1-reachability` (from `origin/main` @ `895e8b6`)

---

## 1. Problem

New families get through onboarding fine (all 7 since 21/10 finished in about 2–3 min and got tasks). Then they close the app and **we have no way to reach them again**.

### Evidence (Supabase, 7 families created 2026-10-21 → 2026-11-29)

| Signal | Result |
|---|---|
| Parent has a push token (`device_tokens`) | **2 / 7** (Luisa KE, Maia) |
| Re-engagement pushes actually delivered | **2** in total across all 7 families (Maia `child_suggestion` 22/11, Luisa `anchor_recovery` 27/11) |
| Suppression reasons on the rest | `kid_engagement` → `pref_off` (routed to a kid with no token); `anchor_recovery` / `activation_nudge` / `child_invite_reminder` → `all_dead` (parent has no token) |
| `parent_engagement` | bell-feed only by design (`SKIP_PUSH_TYPES`), never pushed |
| Emails sent | **0**. The last row in `email_logs` is 2026-02-24. `pkg/lifecycle-emails` stalled at Phase 0 (Resend account + DNS, Adi). |
| Families active after Day 1 | 1 / 7 (Maia: 6 tasks on Day 1 morning, then silent) |

Shared-device families (5/7) are the ones the kid-routed channel can't reach, and the parent is the only device. If the parent declines or never sees a meaningful push ask, the family goes dark after Day 0.

### Why the current ask underperforms (code, `origin/main`)

- `src/components/NotificationGate.tsx`: the parent pre-prompt is a **generic modal** that pops 1.2s after *any* screen renders while permission is `unknown`. It isn't tied to a moment where the parent can see the value, and it can pop during onboarding steps.
- Copy (`pushPrePrompt.parent.*`): *"When your child wants to share or finishes something, we'll let you know."* For a shared-device parent this offers nothing: the kid finishes tasks on the parent's own phone. The real value for them, a heads-up at routine time tomorrow, is never offered.
- `src/lib/pushTelemetry.ts` logs accept/decline only to Sentry breadcrumbs. **We can't tell per family whether the ask was shown, declined, or never appeared.** That's why this diagnosis is "2/7 have a token" and not "X/7 declined".

---

## 2. Scope

### In scope
| Phase | What | Risk |
|---|---|---|
| **P0 — Measure the ask** | Mirror the push funnel steps (`preprompt_shown/accepted/declined`, `permission_result`, `upsert_token` outcome) into `onboarding_events` via the existing `logOnboardingEvent`. No schema change: `event_type` is free text with no CHECK constraint (verified). No PII, same rule as `pushTelemetry`. | ~0 |
| **P1 — A contextual ask inside onboarding** | Right after the first task is completed (`UStep6_FirstTask` → `first_task_complete`), add an in-flow card: offer a reminder **at the routine's time tomorrow**, in the parent's voice. Tap → OS dialog (native) / `Notification.requestPermission` (web, the tap is the required user gesture). Declining is one tap and carries no penalty. If the onboarding ask has already been shown, `NotificationGate`'s generic modal stays quiet for that session; the existing denied-banner path is unchanged. | Low; client only, OTA-able |
| **P2 — Day-1 reminder content** | Make sure the first push a newly-tokened parent gets is the routine-time heads-up the card promised (reuse `activation_nudge`; check its trigger fires within ~24h of family creation, not later). Read-only check first; change only if the timing is off. | Low–Med; server cron |

### Out of scope, tracked separately
- **Day-1 email.** Blocked on `pkg/lifecycle-emails` Phase 0 (Resend account + DNS, **Adi**). Once that's done, its Phase 2–3 (consent ask + T2) cover this. Nothing here duplicates it.
- **Self-serve teens.** In 3/7 families the child's name equals the parent's name (usman/usman, Emma/Emma, Maia/mia), and 2 chose "own phone" and sent the invite to what is likely their own device. Needs its own package and its own Values Check (account ownership, age, consent). Proposed slug: `pkg/self-serve-teen-path`.
- Parent-fallback routing for `kid_engagement`. Stays deferred per `kid-nudge-parent-fallback/SPEC.md` §3.C. This package makes the parent reachable in the first place, which is that SPEC's precondition.

---

## 3. P1 design detail

**Placement:** onboarding, between `first_task_complete` and `7_access`. The parent has just watched the kid complete something real, so the value is concrete.

**Coverage for the families that skip the first task:** 5/7 reached `first_task_complete`, but 2 did not — Kesem stopped before the task step, Ainur skipped it. For them the card would never fire at the primary slot. So the ask has a **fallback slot at `8_complete`** (the last onboarding screen): if `first_task_complete` was not seen this session, show the card there instead, with a generic reminder subject ("today's routine"). Exactly one of the two slots fires per family — primary when the task was done, fallback otherwise — so no one is asked twice and no one is missed.

**Draft copy (EN-first; HE after approval). Needs Adi + humanizer + Gemini check before shipping:**

> **Want a heads-up tomorrow?**
> We'll send one quiet reminder when it's time for {{firstRoutineTask}}. Just one, nothing else.
> [ Yes, remind me ]   [ Not now ]

- `{{firstRoutineTask}}` comes from the generated routine (M2/M3 anchor-routine work). Fallback: "today's routine".
- Parent voice only. This is not a kid screen, so no BUDDY and no rewards.
- No guilt on "Not now": no "you'll miss out" and no second ask in the same session.

**Platform parity:**
| | Android | Web |
|---|---|---|
| Permission call | `usePushRegistration().register()` (existing) | same hook → `registerWebPush` (existing, VAPID) |
| Unsupported (old browser / iOS Safari non-PWA) | n/a | card is hidden, flow continues, `permission=unsupported` logged |
| Verify | emulator Pixel_7 via `metro_acquire` | `npm run web` + preview tools |

**Success metric (P0 makes it measurable):** share of new parents with a live token by end of Day 0. Baseline 2/7 (~29%). Target ≥ 60%. Secondary: share of tokened parents with any activity on Day 1–3.

---

## 4. Values Check

**Pillar 1 — Intrinsic Motivation**
1. Would the kid want it without a virtual reward? Yes. The reminder is about their own routine, and it carries no coins or BUFFs.
2. Does it bring the kid closer to a reward they chose? Neutral. It keeps the routine alive so their chosen rewards stay in reach. It doesn't invent a new reward.
3. "I want" or "I have to"? It's opt-in, one tap, and asked once. Parent-side only.

**Pillar 2 — Positive Coaching**
1. Does the copy shame, compare, or show failure? No. There's no "you missed" and no counts.
2. If the parent declines, is the response empathy or pressure? Empathy: no re-ask in the same session, and the existing weekly re-ask cadence (`usePushPromptDismiss`) stays.
3. Any suffering/loss mechanic? No. Pause Mode still silences every push (existing gate; see the §2.O1 caveat in `kid-nudge-parent-fallback` for `kid_engagement`, which this package doesn't touch).

**Pillar 3 — Independence-Building**
1. More capable without the app? It's a Phase-1 scaffold ("parent + app remind", PRD §6.1). It's needed so the scaffold exists at all, and it's meant to fade.
2. Does the kid have a voice? Not in this ask; it's a parent device permission. The kid's own reminders stay on the kid path.
3. Still necessary in 6 months? The ask is a one-time setup step and doesn't grow.

**Result: passes, with one note for Adi:** P3.2 is "no kid voice" by nature (an OS permission on the parent's phone). Flagging it, not hiding it.

---

## 5. Decisions needed from Adi

1. **Approve the P1 card placement + draft copy direction** (final wording goes through humanizer + Gemini).
2. **Lifecycle emails Phase 0:** do you want to set up the Resend account + DNS now? It's the only blocker on the email half of Day-1 reachability.
3. **Self-serve teens:** open `pkg/self-serve-teen-path` as the next package after this one?

---

## 6. Idea — parent-pull loop (proposed sibling package, NOT this one)

> Surfaced from FindMyKids research (2026-11-29). Out of scope here; needs Adi + its own Values Check. Candidate slug: `pkg/parent-pull-glance`. Connects to the parked `project_parent_week_strip`.

**The gap this package doesn't close.** `day1-reachability` makes the parent *reachable*. It does not give the parent a reason to open BUFF **on their own**. FindMyKids retains because the parent self-initiates (they want to know where the kid is) and its best notification is useful to the parent even when the kid does nothing ("arrived at school"). BUFF's value is gated on active kid engagement — the fragile link. Every family since 21/10 went dark on Day 2 because nothing pulled the parent back.

**The idea.** One small, honest parent-glance that is worth opening even on a zero-task day:
- A "how today went" week strip on the parent dashboard (the parked week-strip): dots for the last 7 days, calm and factual, no score.
- The one push the parent opts into (P1 of this package) deep-links **into that glance**, not a cold app-open.
- It must read as useful on a quiet day too — "nothing today, and that's okay" — never as a nag or a failure count.

**Hard values constraint (why this is a separate package, not a bolt-on).** The FindMyKids mechanic that transfers is *parent-pull*. The one that must NOT transfer is *surveillance* — PRD §6.4 and Pillar 2 forbid BUFF becoming a monitoring tool. So the glance shows **the child's own wins as the child chose to share them**, never location, never a "caught them slacking" framing. If the only way to make the parent open the app is to let them police the kid, we don't build it. That trade-off is Adi's call, documented here so it isn't made silently inside a feature.

**Open question for Adi:** is a parent-pull loop a direction you want at all? It's a philosophical fork (BUFF has deliberately been kid-first, parent-light), not just a feature. Answer decides whether `pkg/parent-pull-glance` gets written.

---

## 7. Exit deliverables (per CLAUDE.md)
- `docs/sessions/day1-reachability/STATUS.md` + `TESTS.md` (Android + Web rows, Values Check row)
- `SPEC_SYNC.md` → touches `docs/BUFF_FLOWS.md` (onboarding journey) and the FCM SPEC (pre-prompt now has two entry points)
- `INTEGRATION_LEARNINGS.md` entry: the push funnel was Sentry-only, so there was no per-family visibility
- `docs/RELEASE_QUEUE.md` row on merge; P1 ships via OTA (client-only), and P0 rides along
