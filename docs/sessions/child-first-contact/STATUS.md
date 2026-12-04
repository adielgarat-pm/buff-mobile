# STATUS — pkg/child-first-contact

Branch `pkg/child-first-contact` (from `origin/main` @ `cd4d9d0`). Adi: "Start P2 SPEC" 2026-12-02.

**DESIGN APPROVED 2026-12-02** — SPEC v2 (`SPEC.md` EN canonical + `SPEC.he.md` HE) after a 4-discipline review (`REVIEW.md`: product, QA, architect, ADHD-parent — all GO-WITH-CHANGES, folded in). Two key decisions resolved: anchored-choice-with-visible-consequence (not presentation-only), and "best with parent, works without" (soft coaching line, no blocking gate). **Build approved (Adi, 2026-12-03)** — all minor decisions closed (§7.4–7.6), copy direction set (§7.1). C1 build underway chunk-by-chunk.

| Phase | State | Commit | Tests | Notes |
|---|---|---|---|---|
| Design (SPEC v2 + review) | ✅ approved | aabcf0a | n/a | SPEC.md/SPEC.he.md v2 + REVIEW.md (incl. round 2 on decision #2). Values 9/9 by design. |
| C1 implementation review + process audit | ✅ done | (this commit) | n/a | REVIEW.md §7 (C1: must-fix `rankMissionsByProximity`, mount in ChildTabs, Rule-11 Reachability test, degrade matrix) + §8 process audit. Fixed 2 compliance gaps: added README/ROADMAP/TESTS + Capability Check (§0.5) per WORKFLOW.md §240/§196. |
| C1 — FirstContactGate + coaching line + anchored choice + single-focus | ✅ done (Hat-1 + Hat-4 sign-off) | f7b8921 → fdfb1dd | jest 172 suites / 1418 tests; tsc 0 | C1a `rankMissionsByProximity` (pickFirstMission delegates) · C1b `useFirstContactSeen` per-childId · C1c i18n §7.1 (en+he) · C1d `FirstContactMoment` overlay · C1e `FirstContactGate` + ChildTabs wiring. Parity by construction (no native import). **Hat-4 approved by Adi 2026-12-03 (sign-off; live device run waived).** |
| C3 — co-design measurement | ✅ done (Hat-1) | e0a9960 → (this commit) | jest 173 suites / 1430 tests; tsc 0 | C3a `firstContactTelemetry` (start_choice_shown/made, module-Set dedupe, rankVariant) + 2 free-text event types · C3b wired into FirstContactGate (shown on render, made on commit/skip by rank) + ChildTabs passes familyId + source · C3c `scripts/child-first-contact-funnel.sql` (opened→shown→made/skipped→first-win-48h, split by surface+band, observational pre/post baseline). JS-only → OTA, no build. |
| C2 — age-gated buddy moment | ⬜ not started | — | — | S–M. BuddyNameModal reuse, junior-only. |

## Open for Adi
- ✅ Minor decisions §7.4–7.6 all resolved (Adi, 2026-12-03): teens = choice+focus no buddy; D/C out of scope; copy direction approved (§7.1).
- ✅ Build approved (Adi, 2026-12-03): C1 confirmed self-contained → build underway, chunk-by-chunk diffs.
- Per-chunk `approved, proceed` still applies before each new chunk lands.

## C1 Values re-check (against implemented behavior, 2026-12-03) — 9/9 hold
- **P1** (1) choice shown with no reward attached ✅ (2) the move IS the child's own choice ✅ (3) "I want": dismissible coaching line + one-tap ×, never a gate ✅
- **P2** (1) body-double copy, "Your pick."/"Your call.", no nag ✅ (2) skip is first-class — × closes, nothing lost, no sad state ✅ (3) no buddy in C1 (C2) ✅
- **P3** (1) practicing the choice is the skill ✅ (2) the child chooses ✅ (3) once-per-child (per-childId flag + mark-on-shown), then steps aside ✅
- Child-alone path verified: no presence check, onSkip/onPick both close cleanly, zero-task open shows nothing and preserves the one-shot.

## Notes
- 8 commits on branch (131a7d9 docs → fdfb1dd C1e). **C1 code complete (Hat-1 green); no PR yet** — pending Adi's call: open a C1-only PR now, or continue C3 (measurement) / C2 (buddy) first.
- Gate on runtime reach: first-contact is auth-gated → **Hat-4 (Adi)** for live verify. Reachability (Rule 11): day-1 reminder push → tap → reset into View-as-Child → `ChildTabs` mounts → `child_first_open` → moment shows on the right child, Android tray + cold-kill AND web.
- C3 (telemetry) **built**: the moment now fires `start_choice_shown` (on render, variant=band, source=surface) and `start_choice_made` (on commit rank_0/1/2 or skip). Payoff reuses the North Star (first_task_complete within 48h) — no new payoff event. Funnel SQL reads qualitatively (tiny N, observational, v1 pick ephemeral); set `<C3 deploy date>` before running §2.
