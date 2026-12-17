# Gemini Review Pack — First-Win Ignition SPEC

Paste everything below the line into Gemini. Self-contained (Gemini has no BUFF context).

---

You are reviewing a product spec for an activation feature. I want a critical, specific
review — not encouragement. Push back where the logic or the data is weak.

## 1. What the product is
BUFF is an ADHD support app for kids and teens (ages 6–18), used by families. React Native
(Android + Web PWA) + Supabase. It replaces daily parent–child battles over routine/tasks
with daily "wins." Three product pillars that every feature must respect:
1. **Intrinsic motivation** — real rewards the kid actually wants (not virtual coins); never
   manipulative/addictive loops.
2. **Positive coaching** — coach, not cop; failure-safe; no shame mechanics.
3. **Independence-building** — the goal is for the kid to *outgrow* the app; parent is an
   ally, not a surveillance controller.

Key product facts that constrain any solution:
- **Kids rarely have their own login — ~65% of families share the parent's device.** Don't
  assume the kid has their own phone or account.
- **Push-notification reachability is ~5.5%** of kids — push is NOT a reliable channel.
- The canonical "win" is **parent + kid together**; a "winning day" = the kid completed
  ≥ min(3, scheduled) tasks that day.
- Two UI modes: a buddy-character interface for ages 6–12, a dashboard for 13–18.
- The app is free for the whole family; an optional AI coach is the only paid tier.

## 2. The problem (real production data, Dec 2026)
Among genuinely acquired families (legacy migrated accounts excluded), the activation funnel:

| Step | All native (74) | Last-90d cohort (14) |
|---|---|---|
| Created a family | 74 | 14 |
| Created a child profile | 59 (80%) | 14 (100%) |
| **Completed ≥1 task (first win)** | **26 (35%)** | 9 (64%) |
| Had ≥1 winning day ever | 15 | 2 |
| Active in last 30 days | 7 | 4 |
| Active in last 7 days | 3 | 0 |

- **The biggest drop is "created child → first task completed": 56% of families that set up
  a child never complete even one task.**
- Of the 33 stalled families, **32 already have tasks created** — so it is NOT a "nothing to
  do" problem. The child just never completes a first task.
- **Platform split:** Android ignites at **60%** (21 of 35), Web at **21%** (5 of 24). Web
  is a growing acquisition channel but ignites far worse.
- It is NOT overload: ignited families had MORE tasks (avg 10–42) than stalled (~5).

Interpretation: setup works; the **parent→kid handoff ("ignition") fails** — the kid never
actually starts, likely because of shared devices / no kid login / unreliable push.

## 3. The proposed solution (the spec under review)
**Package: First-Win Ignition.** Convert "child set up" into "first task completed" *inside
the onboarding session*, instead of leaving it to a future moment that never comes.

1. **In-session co-completion:** at the end of parent onboarding (child + tasks exist),
   offer "let's do the first one together now" — the kid completes ONE task on the parent's
   device, producing the first win + a celebration, before the parent closes the app. Chosen
   because it does NOT depend on the kid having their own device, a login, or push working.
2. **Web branch:** on web (21% ignite), route the handoff to installing the native app /
   a device-aware join link, since web is the weak surface.
3. **First-win telemetry:** record a first-win event (platform, in-session vs later,
   time-to-first-win) to measure the fix.
4. **Phase-2 fallback:** if no first-win within 48h, a warm *email* nudge to the parent
   (email, not push, given ~5.5% push reachability) to do it together.

Non-goals (deliberately out of scope): retention beyond the first win; any kid-login/own-
device auth; app-store optimization; changing how tasks are generated.

Success metric: lift the "created child → first win" rate, especially on web (21% → target),
and the in-session first-win rate.

## 4. What I want from you (be specific, rank by impact)
1. **Is in-session parent+kid co-completion the right PRIMARY lever** for an ADHD-family
   activation gap, given shared devices + ~5.5% push reachability? If not, what beats it?
2. **Failure modes:** where does co-completion break? (e.g., the kid isn't present during
   the parent's setup; the parent fakes the tap; it feels coerced and violates "coach not
   cop"). How would you design around each?
3. **Make the first win GENUINE:** how to ensure the kid is the real actor (not a hollow
   parent tap) while keeping it warm and shame-free — without requiring a kid login?
4. **Web's 21%:** is "route to native" right, or is there a better web-native ignition path
   that doesn't lose the family at the install wall?
5. **Blind spots:** from ADHD/behavior-activation research and comparable apps (e.g., habit/
   chore/ADHD apps), what are we missing about getting a family to that first win?
6. **Sequencing:** we chose ignition (first win) before retention. Agree, or is retention the
   better first fight given these numbers?

Give me the 3 highest-impact changes you'd make to this plan, and anything in the data
interpretation you think is wrong.
