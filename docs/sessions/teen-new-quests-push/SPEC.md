# SPEC — Teen "New Quests" Push  ·  `pkg/teen-new-quests-push`  ·  **DRAFT**

**Status:** Draft for Adi's review — not approved, not scoped for build.
**Author:** Claude Code · **Date:** 2026-12-06
**Branch note:** drafted while on `pkg/play-aso-listing` (unrelated). This file is a design doc only; a real package gets its own `pkg/teen-new-quests-push` branch after greenlight.
**Trigger for this work:** Adi added 59 Dec-exam study tasks for Itay (teen, 15) and wanted to notify him — and we found BUFF has no kid-facing "new tasks" signal, only the copy-locked BUDDY presence nudge.

---

## 0. TL;DR (עברית)

פיצ'ר: **התראת "משימות חדשות" לילד — מתוחם ל-Teen Mode (13–18)**, בקול אוטונומיה/סקרנות, לא בקול BUDDY-body-double של הקטנים.
למה דווקא טין: הקול הישיר נוגד עקרון נעול לקטנים, אבל עבור מתבגרים הוא **תואם** לקו העצמאות של עמוד 3.
המלכודת שצריך לעבור: לא להדליף אקסטרינסי (עמוד 1) ולא להפוך ל"רדיפת engagement" (עמוד 3). הפתרון בפנים: לנסח "פרס" כ**יעד אמיתי שהילד בוחר**, ולשים תקרת-תדירות קשיחה כך שזו הזמנה ולא נדנוד.

---

## 1. Problem & Why now

- **Re-engagement is our live pain.** Push reachability sits ~5.5%; the activation/retention data says kids who don't return in the first days mostly never do. We have *no* mechanism to tell a kid "there's something new for you here."
- **Concrete gap surfaced today:** a parent builds a real, time-bound plan (Itay's Dec exam schedule) and the kid has no idea it exists until he happens to open the app.
- **What exists today:** the only kid-recipient push is `kid_engagement` → hardcoded BUDDY presence copy ("here, ready when you are"). It deliberately never names tasks/count (IN-2026-05-19-03, kid = body-double). Good for 6–12; too thin for a teen who just got a 3-week study plan.

## 2. Goals / Non-goals

**Goals**
- Tell a **teen** when a parent has added new task(s), so they come back and see what's waiting.
- Do it in a voice that respects teen autonomy and passes all three pillars.
- Make it *useful signal*, not noise: fires only on genuinely new, parent-added work.

**Non-goals**
- Not for Children Mode (6–12) — they keep the BUDDY presence voice, unchanged.
- Not a per-task firehose (today's batch of 59 would've been 59 pushes).
- Not a generic retention/marketing blast. It rides on *real new content*, nothing else.
- Not a virtual-reward dangle ("earn more coins/skins").

## 3. The locked-principle conflict — and how this design clears it

| # | Principle it touches | Source | How we clear it |
|---|---|---|---|
| 1 | Kid microcopy = body-double; never name tasks/count/rewards | IN-2026-05-19-03 | **Teen-scoped.** The body-double rule was built for 6–12. Teens (13–18) are the autonomy tier (Pillar 3 explicitly splits the modes). Young kids untouched. |
| 2 | Kid task copy carries no category/"why" | kid-copy rule | Category used *lightly and optionally* at the teen tier only ("new **learning** quests"), never a "why"/lecture. |
| 3 | Pillar 1: no extrinsic dangle | BUFF_VALUES §Pillar1 | Reframe Adi's "goals for new rewards" as **a real reward the teen chooses** (ComicCon/movie — the Pillar-1 "Yes" example), i.e. a *self-set goal*, not app coins. |
| 4 | Pillar 3 anti-pattern: engagement/DAU as the goal; app chases | BUFF_VALUES §Pillar3, D-2026-05-02-14 | Hard frequency cap (≤1/day), activity suppression, and **fires only on real new tasks**. It's an invitation tied to content, not a scheduled nag. |

**Net:** the feature is defensible *specifically because it is teen-only, content-triggered, and frequency-capped.* Drop any one of those and it starts failing Pillar 1 or 3 — see Values Check.

## 4. Scope & mechanism

- **New notification type:** `teen_tasks_added` (kid-recipient). Precedent already exists: `teen_task_added` (teen→parent FYI). This is the mirror (parent→teen).
- **Edge function (`push-notification-fanout`) changes — small:**
  - add `teen_tasks_added` to `KID_RECIPIENT_TYPES` (recipient = `child_id`);
  - map it in `TYPE_TO_PREF_COLUMN` → `notif_child_reminders`;
  - add teen copy (HE+EN) to `copyForType`.
- **Eligibility gate (all must hold):** child is Teen mode (13–18 / teen access), `notif_child_reminders` ≠ false, activity-suppression passes (not seen <5 min), **frequency cap ≤1/day**, quiet-hours respected.
- **⚠️ Batching is the real design risk.** A parent adding N tasks must yield **one** push, not N. Options:
  1. **Daily digest cron** — once/day, "new quests were added" if any landed since last run. Simplest, safest, naturally dedupes. *(recommended for v1)*
  2. Debounce window — coalesce inserts within e.g. 10 min into one notification.
  3. Client "done adding" commit — parent explicitly notifies. More control, more UI.
- **Deep link:** push opens the teen's HQ/Quests with a "what's new" emphasis.
- **Category:** carried in `entity_name` (the dominant category of the batch), used lightly in copy.

## 5. Copy — post-Gemini synthesis (**DRAFT v2**)

Gemini review (2026-12-06) + our judgment. Outcome: **V1 wins; V2, V3 and the category tint are out.** Itay's locale is **EN**, so EN is primary for him.

- **V2 dropped** — "pick a goal worth working toward" reads like a school counselor; HE "משימות מחכות / יעד ששווה לכוון אליו" reads like a school portal (Mashov/Classroom) → ADHD-avoidance trigger. This also drops the explicit **reward-goal framing** (Adi's original idea): stated outright it preaches; the ownership line below carries the motivation implicitly instead.
- **V3 dropped** — childish for older/non-gamer teens; "משימות טריות"/"HQ" unnatural in HE. Could return only as an opt-in Gamer-mode skin.
- **Category tint dropped** — "learning"/"משימות למידה" screams homework → avoidance. ⚠️ conflicts with Adi's "with the category" ask → her gate (G4).
- **HE fixes adopted** — gender-neutral (no masculine תראה/בחר → impersonal להציץ/לבחור); "נחת" → more natural phrasing.

**✅ LOCKED (Adi, 2026-12-06): Option A — Autonomy / ownership.** No category (dropped per Adi). Explicit reward/goal framing dropped — ownership carries the motivation implicitly.
- EN — title: `Your plan, your call 👀` · body: `A few new things are in — take a look and pick where to start`
- HE — כותרת: `התוכנית שלך, ההחלטה שלך 👀` · גוף: `עלו כמה דברים חדשים — אפשר להציץ ולבחור מאיפה להתחיל`

**Fallback kept on file — Option B — Zero-pressure (softest; for a teen gone weeks)**
- EN — title: `Quick heads-up 👀` · body: `Your plan got an update. No rush — take a look whenever`
- HE — כותרת: `רק עדכון קטן 👀` · גוף: `התוכנית שלך עודכנה. בלי לחץ — שווה הצצה כשנוח`

> Steered off Gemini's "make it yours / לסדר אותה בדרך שלך" — it overpromises *rearranging* the plan; "pick where to start / לבחור מאיפה להתחיל" matches the actual UX (teen chooses what to tackle).
> Before ship: final pick gets one humanizer pass; re-verify HE gender-neutrality in context.

## 6. Values Check (mandatory — honest, including the strained lines)

**Pillar 1 — Intrinsic Motivation**
1. Would the teen want this without a virtual reward? → **Yes**, *if* copy points at real/self-chosen goals (V1/V2). A "+coins/skins" framing would **fail** — explicitly excluded.
2. Does it move the teen toward a reward *they* chose vs one the app made? → **Yes** with V2's self-set-goal framing; **watch**: don't let it imply app-made rewards.
3. Does success feel like "I want" or "I must"? → **"I want"** only if voice stays invitational and frequency-capped. A daily nag flips it to "I must" → why the cap is non-negotiable.

**Pillar 2 — Positive Coaching**
1. Any copy that shames/compares/counts failure? → **No** (no counts, no "you missed", no "you have 59 to do").
2. If the teen ignores it, is the response empathy or pressure? → **Empathy** — no follow-up chase, no "you still haven't…".
3. Any suffering/loss/anger mechanic? → **No**.

**Pillar 3 — Independence-Building**
1. More capable *without* the app, or more dependent *on* it? → **Neutral→positive** if it surfaces a real-world plan (study for real exams) rather than in-app loops. **Risk**: if it becomes generic "come back" bait, it's dependency/DAU bait → fails. Guardrail: content-triggered only.
2. Does the teen have a voice? → **Yes** — teen can toggle the channel off (`notif_child_reminders`), and V2 invites *them* to choose.
3. In 6 months still necessary, or done its job? → It's a standing signal, but it earns its place only while parents actively add plans. **This is the line to watch** — it must never become a scheduled retention ping divorced from real new content.

**Verdict:** Passes **only** in the teen-scoped, content-triggered, frequency-capped form. The two lines most likely to drift it into failure: (a) reward framing → keep self-chosen/real; (b) turning it into a scheduled re-engagement nag → keep it tied to actual new tasks.

## 7. Open questions / Adi gates
- **G1:** Teen-only for v1 (6–12 stay BUDDY-voice)? *(recommended yes)*
- ~~**G2:** Batching model~~ → **RESOLVED (review below): reuse the cron-scan pattern** (`scan_for_teen_new_tasks` → one notification per teen → webhook → fanout). Coalesces N task-inserts into one push.
- ~~**G3:** Copy variant + reward-framing~~ → **RESOLVED (Adi 2026-12-06): Option A, reward/goal framing dropped.**
- ~~**G4:** Category tint~~ → **RESOLVED (Adi 2026-12-06): dropped.**
- **G5:** → **LARGELY RESOLVED (review below): reuse `experienceBand`** (teen = age_group∈{12-14,15-18}, else gamer-skin bridge). **Caveat:** gate the *push* stricter than the UI band — exclude known-young (6–11) gamer-skinned kids, or teen copy reaches a real young kid.

## 8. Phasing (post-greenlight)
1. **P1** — new type + fanout copy + eligibility gate + deep link (Values Check in TESTS).
2. **P2** — batching/digest mechanism (the hard part).
3. **P3** — teen notification-settings surface + quiet hours; measure (opens, not just sends).

---

# Multi-lens review

## A. Product (PM)
- **Real gap, small build.** Mirrors existing `teen_task_added`; fanout change is modest. The *only* genuinely hard part is batching (§4 ⚠️) — don't ship without it or the first power-parent (you, today) spams the kid 59×.
- **Edge cases:** stale tokens (Itay's is 85 days old → likely dead; Expo returns DeviceNotRegistered, auto-pruned), shared-device families (token belongs to a profile, not a person — a push "for the teen" may buzz a shared phone), teen in Children-mode family, locale mismatch (Itay = EN).
- **Metric that matters:** push → *open within 24h*, and did the teen *act on* a new task. Sends alone = vanity; and §Pillar3 explicitly bans DAU-as-goal, so instrument outcomes, not reach.
- **Dependency:** teen age-range definition (G5) overlaps the open 13-15/13-17 FLAG — resolve before scoping.
- **Recommendation:** v1 = teen-only, daily-digest, V2 copy. Thin, safe, measurable.

## B. Product Marketing
- **Positioning:** this is a *retention/activation* lever, not acquisition. Its honest pitch: "BUFF tells your teen when you've set them up for something real." That's a parent-trust story, not a growth-hack story.
- **Fatigue risk is the headline risk.** One mistimed or repetitive push and a teen mutes BUFF forever — and teen muting is terminal (we can't re-reach them). Frequency cap + content-trigger *is* the brand protection, not just a UX nicety.
- **Narrative fit:** aligns with the "kid own-login = ignition" insight — a teen with their own reachable device + a reason to return is exactly the ignition pattern. This feature is the "reason to return."
- **Don't** market it as "we'll nudge your kid to do homework" — that's the Joon framing we reject. Market the *autonomy*: "they decide what to tackle."

## C. Coach (Pillar 2 — Positive Coaching)
- A re-engagement ping after a long silence is the exact moment coaching tone matters most. The Welcome-Back principle (D-2026-05-02-17: "you're back, let's start fresh", no missed-day count) must govern this copy too.
- **Hard no on counts/pressure:** never "you have 59 new tasks" / "you haven't started." That's failure-counting (Pillar 2 anti-pattern). V1/V2 are clean; keep it.
- **Coach, not dispatcher:** the push invites, the teen chooses. If ignored, silence — no escalating reminders (mirrors "no reminders in pause mode" — the app doesn't chase).

## D. Cognitive / ADHD-clinical
- **Novelty is a genuine lever for ADHD brains** — "something new" is dopaminergically salient and a legitimate, non-manipulative pull. V1 ("something new landed") leans into this honestly.
- **But reward-sensitivity cuts both ways:** ADHD teens are *more* prone to extrinsic-reward capture, so Adi's "goals for new rewards" instinct is powerful *and* exactly where Pillar 1 is most at risk. The self-chosen-real-reward reframe (V2) keeps the salience while pointing it outward (real life), which is the clinically healthier target.
- **Load/overwhelm:** the push must not transfer the *volume* of the plan (59 tasks) into the teen's head at once — that's an executive-function overwhelm trigger. "Take a look," not "here's your mountain." One push, one calm door-in.
- **Timing:** avoid school hours / late night; land it when a teen has agency to act (afternoon/early evening). Quiet hours mandatory.

## E. Fun / game-feel
- **"Quests/missions/unlocked" is the right register** for a teen, especially Gamer mode — reframes "parent assigned you work" into "new content dropped," which is strictly better vibe.
- V3 + Gamer theming (HQ, ⚡) makes the return feel like loot, not chores. This is the most *motivating* variant.
- **Tension with Cognitive/Pillar-1:** the more "loot drop!" we make it, the closer it drifts to extrinsic hype. Resolution: let the *theme* be fun (quests/HQ) but keep the *promise* honest (see what's new + set your own goal) — fun wrapper, intrinsic core.

## Cross-lens synthesis (my recommendation)
- **Build it — teen-only, content-triggered, frequency-capped, daily-digest, V2 copy (V3 skin under Gamer mode).**
- The three lenses pull in a consistent direction; the single real conflict is **Fun/PMM wanting reward-hype vs Cognitive/Pillar-1 warning against it.** Resolve by: fun *theme*, honest+self-directed *promise*. No "earn more rewards" copy.
- **The two guardrails that keep it values-passing (and that I'd treat as non-negotiable in TESTS):** (1) fires only on real new tasks, never on a schedule; (2) ≤1/day with activity + quiet-hours suppression.
- Hardest engineering bit = batching; everything else is a light extension of the existing fanout.

---

# Pre-implementation review — Architect · Senior Engineer · Product Lead (2026-12-06)

### Grounding (verified in code + DB this session, not from memory)
- **Parity is inherent.** `push-notification-fanout` already dispatches to BOTH native (`device_tokens`/Expo) and web (`push_subscriptions`/VAPID). It is **DB-webhook-triggered on `notifications` INSERT**. (CLAUDE.md Android+Web non-negotiable → met for free.)
- **The batching pattern already exists in prod:** `scan_day1_routine_reminder`, `scan_for_child_invite_reminder`, `scan_for_activation_nudge` are pg_cron functions (every 30 min / daily) that INSERT into `notifications`, deduping via `NOT EXISTS`. This is the batching answer.
- **Canonical teen signal already exists:** `src/lib/experienceBand.ts` → `experienceBandFor(age_group, skin)`: teen if `age_group ∈ {12-14,15-18}`; when age is missing, gamer-skin → teen (legacy bridge, D-2026-08-30).
- **Data reality:** **~56% of children have no `age_group`.** Itay himself has `age_group`/`birth_date`/`grade_level` all **null** — he's "teen" only via the gamer-skin bridge, and his `child_preferences` even says `age_mode:'kid'`/`theme:'mint'` while `pro_settings.child_theme:'gamer'` (conflicting mode signals = data drift).

## 1) Architect
- **Reuse, don't invent.** New `scan_for_teen_new_tasks()` pg_cron fn (mirror `scan_day1_routine_reminder`) → inserts ONE `teen_tasks_added` row per eligible teen → existing webhook → existing fanout (+type in `KID_RECIPIENT_TYPES`, +copy). No new delivery infra, no new webhook, likely **zero schema migration** (all columns exist).
- **Batching solved by the scan:** fire when a teen has ≥1 task `created_at` since last notify AND no `teen_tasks_added` in last 24h (`NOT EXISTS` dedupe). Today's 59-insert case → exactly one push.
- **Reuse the day1 scan's guards:** pause-mode check, timezone-aware window, token-exists, pref column — all already modeled there.
- **The one real seam — the teen gate.** `experienceBand` is a UI-*depth* axis, deliberately decoupled from age. As a *copy-voice* gate it **over-includes** young kids who merely picked the Gamer skin (gamer is a day-0 default) → a 7-year-old could get teen "your plan, your call" copy, breaking the kid-body-double principle for a real young kid. **Gate the push stricter than the UI:** `age_group ∈ {12-14,15-18}` OR (age missing AND gamer-skin). Never teen-voice to a known 6–11 child. Young kids stay on the BUDDY nudge.

## 2) Senior Engineer (code review)
- **Change surface small & additive:** (a) one SQL fn + one cron row; (b) ~15 lines in `push-notification-fanout` (sets + he/en copy); (c) client: route the new `type` (deep-link to teen HQ + in-app bell). **No native modules → no launch-crash/Sentry-blind-spot risk** (IN-2026-06-17).
- **Edge cases to test:**
  - **Token staleness** — Itay's token is 85 days old → likely `DeviceNotRegistered`; fanout auto-prunes. The *first* real send may silently no-op; don't read "0 delivered" as a bug. (Chicken/egg: re-engagement needs a live token, which needs a recent open.)
  - **Shared device** — token is per-profile; a teen push may buzz a parent-held phone. Acceptable, note it.
  - **Active-teen** — fanout skips if `last_seen<5min`; also consider scanning only teens inactive >24h (don't ping someone already in the app).
  - **Quiet hours / tz** — reuse the day1 tz window; never fire at night.
  - **Dedup/race** — `NOT EXISTS` 24h cap + `notification_pushes` PK idempotency already guard double-sends.
  - **Locale** — Itay=EN; copy must branch he/en (fanout already does).
- **Pre-existing data bug (flag to Adi, do NOT fix here):** Itay's `child_preferences.age_mode:'kid'`+`theme:'mint'` contradicts `pro_settings.child_theme:'gamer'`. Whichever the gate reads matters — worth a cleanup pass, out of scope for this package.
- **Effort:** ~0.5–1d P1 (type+copy+gate) + ~0.5–1d P2 (scan+cron+tests). Small.
- **Tests:** Values check in TESTS.md; unit the gate (young-gamer **excluded**, 12–18 included, null-age-gamer included); SQL-test the scan coalesces N→1 + 24h cap; he/en copy.

## 3) Product Lead
- **Strategic fit: strong.** This is the "reason to return" half of the ignition pattern (kid-own-login + a live reason). Reachability is our ceiling; this is a rare *content-honest* re-engagement lever.
- **But it rides on a precondition we mostly fail — a live push token** (56% no age, ~5.5% reachability). For most kids it won't deliver until they've already returned once. **Frame v1 as "capture the teens who ARE reachable," not a reactivation silver bullet** — pair with ignition work, don't expect it to stand alone.
- **v1 scope cut:** teens only · ≤1 push/day · content-triggered only · Option A copy · no category. Defer: young-kid variant, Gamer V3 skin, goal flows.
- **Values guard:** the moment it becomes a scheduled "come back" ping untied to real new tasks, it fails Pillar 3 (engagement-as-goal). Keep it strictly content-triggered; hold the young-gamer exclusion or we break kid-body-double.
- **Measure outcomes, not sends:** push→open in 24h, and did the teen act on a task. If opens don't move, kill it — don't tune it into nagging.

## Combined verdict — **GO, with conditions**
1. Gate the push **stricter than the UI band** — exclude known-young (6–11) gamer-skinned kids.
2. **Strictly content-triggered + ≤1/day.**
3. **Measure opens, not sends.**
4. Treat as a **complement to ignition**, not standalone reactivation.

**Resolved by this review:** G2 (batching = cron-scan) · G5 (teen = `experienceBand` + stricter copy gate). **Still needs Adi:** final go/no-go + priority vs other work.
