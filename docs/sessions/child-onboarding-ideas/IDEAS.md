# Child Onboarding — Improvement Ideas

> **Mode:** research-only exploration (Plan Mode). No code, no schema, no deps.
> **Deliverable:** a prioritized options doc for Adi to review and pick from.
> **Date:** 2026-11-30
> **Author:** CC (child-onboarding-ideas session)

**All copy below is placeholder/draft** — direction only, to be run through the humanizer + Gemini pass before it ships. Every idea has a mini Values Check; none proposes a kid-login UX, and all respect Android + Web PWA parity.

---

## 1. Current-state map — what the CHILD actually gets

The "onboarding" flow (`src/screens/onboarding/unified/UStep1…UStep8`) is **entirely parent-authored and `PARENT_THEME`-styled**. The parent names the child, picks the goal (`UStep2_Goal`), the challenges (`UStep3_Challenges`), and the motivators/rewards (`UStep4_Motivator`). The child is a *subject* of this flow, not a participant in it.

**The only moment the child is present inside onboarding** is `UStep6_FirstTask` ("do the first mission together, now"):
- A presence gate first — *"are you two together right now?"* — and if not, it writes nothing and skips to handoff (`UStep6_FirstTask.tsx:61`, the anti-fake-activation guard).
- If together: one starter task (nearest-to-now via `pickFirstMission`) is shown, the child taps **Mark done**, and the first `daily_progress` row is written with `source='onboarding_first_task'` (excluded from the real-activation metric). Then 🎉.
- This screen is still styled in `PARENT_THEME` — it's a parent-facing card with the child tapping along, not a kid-themed moment of their own.

**Handoff** (`ChildAccessStep`) offers three *equal* access paths — own phone / home computer / shared device — and for `shared_device` (the ~65% case) `UStep8_Complete` resets into the dashboard in **View-as-Child** (`previewChildId`). That reset is the hinge: **the child's real first contact with BUFF-as-theirs happens AFTER onboarding ends**, when they land on `ChildDashboardScreen` / `GamerDashboardScreen`.

**What the child sees at that first contact:** a populated dashboard (3–5 routine-shaped starter tasks + seeded rewards from M2 anchor-routine work) and their BUDDY — *with no orientation, no "this is yours," and no moment of their own.* Confirmed gaps:
- **No first-run child welcome / coachmark.** `WelcomeBackModal` only fires for a *return* after 3+ days; there is no first-time equivalent. The child is dropped cold onto a full screen.
- **The child never meets or names their BUDDY.** `BuddyNameModal` exists but is only reachable from `ChildSettings` / `GamerMeAndBuddy` — buried, discovered by accident if at all. The buddy that is supposed to "grow with the child" (Pillar 1) is handed over pre-set and anonymous.
- **The child chooses nothing.** Goal, challenges, motivators, reward, buddy skin and name were all picked by the parent. Pillar 3 ("the child is a stakeholder — ownership drives compliance") is absent at the exact moment ownership is formed.

**Why this matters against the data:** activation is ~5%; 18/19 parents never return post-Day-0 (`project_activation_crisis_2026_07`), and the forensic signal for the families that *do* ignite is **the kid logging in / taking their own first action within 48h** (`project_kid_own_login_ignition`: 10/10 ignited families had kid-logins, 19 dead families had zero). The current flow optimizes the *parent's* path to "done" and leaves the child's first moment — the thing most correlated with ignition — to chance. Sustained families share a **fixed routine + kid engagement + rewards** (`project_sustained_families_pattern`); M1–M3 built the routine, but the child's *felt ownership* of it is still thin.

---

## 2. Improvement ideas

Effort: **S** = ≤1 small package, **M** = one package, **L** = multi-phase / needs new state or schema (out of scope to build here; flagged for a future package).

### Idea A — "Meet your buddy" moment at first child contact *(S–M)*
When the child first lands in View-as-Child (or on their own device), show a one-card, kid-themed intro: the buddy waves, says its skin-default name, and offers *"Want to give me a name?"* → opens the existing `BuddyNameModal`. One tap to skip. Fires once (needs a per-child "seen" flag).
- **Pillar tie:** P1 (buddy that grows *with the child* — the relationship starts with the child, not pre-assigned) + P3 (first act of ownership is the child's). **Data tie:** kid's own first action in 48h = ignition signal; naming is a zero-stakes first action that is *theirs*.
- **Parity:** pure RN component + one boolean flag; identical Android/Web. The modal already exists.
- **Values Check:** ✅ wanted without any reward (naming a friend); ✅ empathy/invite tone, no pressure, skippable; ✅ builds the child's sense of agency, not dependency. Body-double voice — no mention of tasks/BUFFs/counts.

### Idea B — Kid-themed first-task celebration (split UStep6's "done" into a child moment) *(S)*
Keep the parent-facing presence gate, but render the **task + done + celebration** sub-screen in the *child's* theme (Mint/Gamer) with body-double microcopy, so the child's first completion *looks and feels like their app*, not the parent's setup wizard.
- **Pillar tie:** P2 (positive coaching in the child's own voice at the first win) + P1 (the win feels like "I did this"). **Data tie:** `first_task_complete` is the seeded "aha"; making it land as the child's moment strengthens the one in-onboarding child touchpoint we already have.
- **Parity:** theme swap is already supported (`ThemeContext`); same on both platforms.
- **Values Check:** ✅ the child would want the celebration regardless of reward; ✅ pure positive; ✅ neutral on dependency. Microcopy must stay body-double (celebrate the *doing*, never "+X BUFFs").

### Idea C — Let the child pick their buddy skin at first contact *(M)*
Surface the existing `PetSkinPicker` as an optional one-card step in the "meet your buddy" moment (Idea A) — the child picks the animal/skin they want. Parent-set default stays if skipped.
- **Pillar tie:** P3 (autonomy by design — BUFF_VALUES cites buddy-choice as the model independence feature) + P1. **Data tie:** a second low-stakes *child* choice in the ignition window; "ownership drives compliance."
- **Parity:** `PetSkinPicker` already renders on both; no native APIs.
- **Values Check:** ✅ wanted for itself; ✅ no pressure; ✅ pure autonomy. Note: keep it *one* choice — not a skin *shop* gated behind counts (that would fail P1/P3).

### Idea D — A child-authored reward or task proposal in the first session *(M)*
A single kid-voice prompt in the first contact: *"Is there something you're saving up for?"* → the child types one thing, which lands as a **parent-approval-pending** proposed reward (the child-proposed-reward path BUFF_VALUES already endorses). Parent sees it on their dashboard.
- **Pillar tie:** P1 (a real reward the *child* chose — the exact anti-Joon example in BUFF_VALUES §Pillar 1) + P3 (child as stakeholder). **Data tie:** gives the parent a concrete reason to return (an approval waiting) → attacks the "parent never returns" half of the crisis.
- **Parity:** text input + pending row; identical both platforms. (Reuses child-suggest plumbing if present — verify before building.)
- **Values Check:** ✅ the whole point is the child's own want; ✅ invite not demand; ✅ maximal ownership. Must not frame as "earn" — frame as "what do you want to work toward."

### Idea E — Shrink the child's first screen to the *next one thing* *(S–M)*
At first contact, instead of the full 3–5-task dashboard, lead with a single "here's your next thing" card (the nearest-to-now routine step), with the rest tucked below. Mirrors `pickFirstMission` logic already used in UStep6.
- **Pillar tie:** P2 (no overwhelm — ADHD-appropriate; "always close to a win") + P1. **Data tie:** overwhelm at first contact is a plausible drop cause; the core-loop memory is coach→*one* next thing, not a static list (`project_buff_core_loop_coach_to_next`).
- **Parity:** presentation-only; same both platforms.
- **Values Check:** ✅ reduces pressure; ✅ pure coaching; ✅ neutral on dependency. Body-double voice; no counts on the card.

### Idea F — Parent-coached handoff script on the child's first screen *(S)*
A one-line, dismissible coach prompt addressed to the *parent* at the top of the child's first View-as-Child screen: *"Sit next to {name} and let them tap the first one."* Reinforces the family-tool model at the exact handoff.
- **Pillar tie:** P3 (scaffold that fades — parent coaches, child does) + P2. **Data tie:** BUFF is a family tool, parent coaches kid to success (`feedback_family_tool_parent_always_involved`); the handoff is where that either happens or doesn't.
- **Parity:** one banner; identical both platforms.
- **Values Check:** ✅/na (parent-facing coaching copy) — no child-pressure; supports independence-building. Keep it coaching, never surveillance framing.

### Idea G — Make the buddy *say* something at first contact (one line, body-double) *(S)*
Rather than a silent buddy on the dashboard, have it deliver one body-double line on the child's first screen — presence/companionship, never a task nag: *"Hey — glad you're here. I'll be around."*
- **Pillar tie:** P1 (buddy as companion, a body double — `feedback_kid_microcopy_pillar1`) + P2. **Data tie:** the buddy is BUFF's differentiator vs. extrinsic competitors; first contact is where that relationship is won or lost.
- **Parity:** text only; same both platforms.
- **Values Check:** ✅ companionship, not reward; ✅ warm, no pressure; ✅ no dependency mechanic ("I need you or I'll vanish" is explicitly banned). Must never mention tasks/BUFFs/counts.

### Idea H — Measure the child's first-contact funnel *(S)* — do this first
There is rich parent-side onboarding funnel logging (`logOnboardingEvent`), but **the child's first-contact moment after handoff is a measurement blind spot** — we log `onboarding_complete_cta` and the seeded `first_task_complete`, then lose the child until organic `daily_progress` appears. Add lightweight events for: first child-screen reached, buddy intro shown/named, first *organic* (non-seed) task done.
- **Pillar tie:** n/a (instrumentation) — but it's the gate that lets every idea above be judged on ignition, not vibes. **Data tie:** we can't tell today whether the child's first moment helps the 48h-ignition signal; this makes A–G measurable.
- **Parity:** event calls only; identical both platforms.
- **Values Check:** ✅ no child-facing change; PII scrubbing already standard (Pillar 2 children's-app rule).

---

## 3. Recommended top 3

**1. Idea H (measure first) — S.** Cheapest, unblocks everything. Today we optimize the parent's path because that's what we can see; the child's first-contact funnel is dark. Instrument it *before* building A–G so each one is judged against the 48h-ignition signal, not guesswork. One small package.

**2. Idea A (meet + name your buddy) — S–M.** Highest ratio of ignition-leverage to effort. It creates the child's *first own action* (the single strongest correlate of family ignition) at the exact moment ownership forms, reuses the existing `BuddyNameModal`, needs only a once-per-child flag, and is clean on all three pillars. Pair it with **Idea G** (buddy says one line) for near-zero extra cost.

**3. Idea B (kid-themed first-task celebration) — S.** Turns the one child touchpoint we *already have* inside onboarding into a moment that looks like the child's app instead of the parent's wizard — low effort (theme swap already supported), directly reinforces the seeded "aha," and sets up the handoff into A.

**Deferred-but-watch:** Idea D (child-authored reward) is the strongest *parent-return* lever (an approval waiting pulls the parent back), but it's **M** and touches the proposal/approval path — worth a dedicated package after A/B prove the child-first-moment pattern. Idea C (skin pick) folds naturally into A if A tests well.

**Sequencing logic:** H makes the moment measurable → A/G/B build the child's first moment and we read the funnel → D/C extend it once the pattern is validated. Every step is one small package, parity-clean, and reversible.

---

## Appendix — hard constraints honored
- ❌ No kid-login UX anywhere (65% share the parent device via View-as-Child).
- ✅ Family tool: parent stays the coach; child moments are *inside* the parent-present session (Idea F makes this explicit).
- ✅ Kid microcopy = body-double voice; no rewards/tasks/BUFFs/counts in child-facing lines.
- ✅ Android + Web PWA parity noted per idea; nothing proposed needs a native-only API.
- ✅ English-first; all copy is draft, pending humanizer + Gemini.
- ✅ Every idea carries a mini Values Check (3 pillars).

*No code was written. This is a menu for Adi to pick from; any chosen idea enters the normal Package Design → SPEC → Values Check → Plan-Mode loop.*

---

# Synthesis — CC × Gemini (2026-11-30)

A parallel research pass (Gemini) was run against this doc. Below is the synthesis: where Gemini sharpened the thinking, where I pushed back, and a data check I ran to settle the key disagreement. **I did not adopt Gemini wholesale** — two of its points required correcting against the actual code and data.

## The data check that settles it
Gemini's closing challenge was: *check what time of day parents finish onboarding — if most finish after ~20:30, the next-day parent→child bridge is the top lever, before any child-screen polish.* I queried `onboarding_events` (prod, all history):

| Local time band | family_created | child_created | steps reached |
|---|---|---|---|
| Morning 05–11 | 5 | 8 | 16 |
| Afternoon 12–16 | 9 | 11 | 33 |
| Evening 17–20 | 8 | 12 | 30 |
| **Night 21–04** | **12** | **15** | **64** |

**Night is the single largest band; evening+night together = ~59% of children created and ~66% of steps.** A parent finishing at 22:00–01:00 cannot hand the device to a sleeping child — so for the majority cohort the child's first moment *must* be scheduled for the next day, not assumed to happen in-session. **Gemini's reframe is confirmed by our own data.**

Two more facts from the same query that change my own ideas:
- **Volume is tiny:** ~46 children created in ~5 months, 8 `onboarding_complete_cta`, 20 seeded first-tasks. Quantitative A/B reads will be *slow* — bet on mechanism, not on waiting for significance.
- **The child moment is already partly instrumented:** `child_first_open` (72 since 2026-09-27), `presence_answered`, `access_mode_selected` all exist. **My Idea H's framing ("measurement blind spot") was partly wrong** — the gap is only ~3 events (buddy-intro-shown, first *organic* task, handoff-deep-link-opened), not a dark funnel.

## Where I adopt Gemini (real improvements)
1. **Next-day handoff bridge is the #1 lever, not child-screen polish** (Gemini's strongest point, now data-backed). *But* — judgment Gemini lacked: **BUFF already shipped most of this** (`ChildAccessStep` access modes, "send tonight" cohort, day1-reachability #524 day-1 reminder, push pre-prompt). So this is an **extension, not a greenfield build**: (a) make the day-1 reminder deep-link **straight into View-as-Child**, not the parent dashboard; (b) replace the generic "tonight" with an **if-then time anchor** ("when tomorrow — morning / after school / before dinner?", Gollwitzer implementation-intentions). Focused, high-leverage, mostly reuses shipped code.
2. **Ownership trigger = a real child CHOICE, not naming the buddy** (Gemini's disagreement #2 — valid). For ADHD + teens, autonomy over *what we do* beats naming a cute character, and naming risks teen cringe + blank-page paralysis + novelty decay. **I demote my Idea A**: the primary first-contact act becomes a **forced-choice "what do we start with?" (2 parent-seeded options)**; buddy-naming survives only **age-gated to 6–11, 1-tap from 3 suggestions, optional**. This merges the live parts of my A/C/D into one stronger move.
3. **Single-focus card** (= my Idea E, Gemini's #2, Wall-of-Awful / cognitive-load grounded) — adopt. *But temper* Gemini's "hard-hide the dashboard for 24–48h": lead-with-one-card as the default framing is safer than gating content behind new state (less frustrating, less to maintain).
4. **Energy check-in** (Gemini #4) — good, and **BUFF already has Vibe Check + Low Power Mode**; the onboarding-moment version should **reuse Vibe Check**, not build new.
5. **Causality caveat on the 48h signal** (parent-executive-function confound, ADHD heritability) — a genuine epistemic improvement; it's *why* the parent-side handoff lever matters, and a reason not to over-read the correlation.

## Where I hold our line (push back on Gemini)
- **Instrumentation still ships — just bundled, not deferred.** Gemini is right it shouldn't be a standalone first package, but with volume this low the ~3 missing events must ride along with change #1 so the *new* funnel accrues from day one. Don't drop it.
- **No hard content-hiding.** Keep the single-focus *framing* without locking the child out of the rest of their screen.
- **Buddy intro isn't dead, just repositioned.** Gemini over-rotates against it; for 6–11 a warm 1-tap buddy moment is still cheap ownership — it just isn't the load-bearing lever and must never gate the first action.

## Revised priority (supersedes §3 above)
1. **P1 — Next-day handoff bridge** (extend #524): deep-link into View-as-Child + if-then time anchor. Attacks the 95%, data-backed, mostly reuses shipped code. **S–M.**
2. **P2 — Co-Design first contact**: one real child choice ("start with which?") + single-focus card; buddy-name demoted to age-gated 6–11 optional; carry the ~3 missing events along. **M.**
3. **P3 — Age-tone split + reuse Vibe Check energy check-in**, then the kid-themed first-task celebration (polish) last. **S each.**

*Judgment retained, not outsourced: Gemini moved P1 and reshaped P2 for the better; I corrected it on the already-shipped bridge code, the already-existing instrumentation, and against hard content-hiding. All constraints (no kid-login, family tool, body-double copy, Android+Web parity, English-first draft copy) still hold. Copy remains draft pending humanizer + Gemini.*
