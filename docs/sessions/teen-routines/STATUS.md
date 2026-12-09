# Teen Routines — Status

> Package `pkg/teen-routines`. Approved in chat (Adi, 2026-12-09). Branch
> `pkg/teen-routines` off `main` @ `5c8a8e2`.

## Phases

| פאזה | מצב | תאריך | Commit | Tests | Learnings |
|---|---|---|---|---|---|
| 1 — data: 2 tasks + `evening_ef` routine | _passed_ | 2026-12-09 | (this) | tsc ✓ | IN-2026-12-09-01 |
| 2 — engine: `routineKeyFor` + test updates | _passed_ | 2026-12-09 | (this) | starterTasks 42/42; unified+EditFocus 112/112 ✓ | IN-2026-12-09-01 |
| 3 — Exit deliverables (SPEC/STATUS/LEARNINGS) | _passed_ | 2026-12-09 | (this) | — | IN-2026-12-09-01 |

## What shipped

- `evening_ef` executive-function evening routine for **12-18** teens whose main
  goal is organisation/planning (domain 3) or self/time-management (domain 6):
  prioritize tomorrow → name the first step → set alarm → screens off → one good
  thing. Replaces the childish "pack bag / lay out clothes" evening prep.
- Mechanism: `routineKeyFor` (age + domain → routine key); explicit parent
  moment override still wins. See SPEC.

**Data untouched** (engine/library only). Platform Parity: pure TS, Android + Web.

## Open / follow-ups

- **FLAG — package B (deferred):** `social_media` (domain 4) + `life_independence`
  (domain 7) need a **cross-moment** generation shape (their teen content spans
  morning/afternoon/evening; the single-moment routine can't hold it). Engine
  extension, separate package. Also parked: `social_media` task #5 wording
  locked to "משהו אחד לעשות היום במקום לגלול". See IN-2026-12-09-01.
- **12-14 parent choice (optional):** an explicit onboarding prompt ("more
  independent / still needs support") was considered and set aside; default is
  evening_ef for 12-18 with Edit Focus as the escape hatch.
- **Hat-4 (device):** eyeball a 12-18 planning_org onboarding on Android + Web
  (the preview is behind the full onboarding flow).

## Closeout — production data op (traceability)

At Adi's explicit request (2026-12-09), the live teen **שחק**
(`assigned_to` `6de46791-…`, family `a6517799-…`, `buff-mobile` project) had his
5 onboarding tasks corrected in place to the `evening_ef` set, then re-spaced by
Adi. Full-row snapshot taken before the change. Final:

| time | task |
|---|---|
| 17:00 | לכתוב מה הצעד הראשון של המשימה הכי גדולה |
| 20:00 | לכתוב את 1–2 הדברים הכי חשובים למחר |
| 21:00 | לכוון לעצמך שעון מעורר למחר |
| 21:30 | מסכים כבויים חצי שעה לפני השינה |
| 21:45 | להגיד דבר טוב אחד שקרה היום |

Original titles (revert reference): "לארוז את התיק לפי המערכת של מחר",
"להכין בגדים למחר", "לתכנן את מחר, הערב" (the other two were already correct).
No win-back email sent — חגי has `marketing_consent = false` (respected).
