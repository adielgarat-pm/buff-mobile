# STATUS — pkg/child-first-contact

Branch `pkg/child-first-contact` (from `origin/main` @ `cd4d9d0`). Adi: "Start P2 SPEC" 2026-12-02.

**DESIGN APPROVED 2026-12-02** — SPEC v2 (`SPEC.md` EN canonical + `SPEC.he.md` HE) after a 4-discipline review (`REVIEW.md`: product, QA, architect, ADHD-parent — all GO-WITH-CHANGES, folded in). Two key decisions resolved: anchored-choice-with-visible-consequence (not presentation-only), and "best with parent, works without" (soft coaching line, no blocking gate). **No code yet** — chunk-by-chunk build pending `approved, proceed` per chunk.

| Phase | State | Commit | Tests | Notes |
|---|---|---|---|---|
| Design (SPEC v2 + review) | ✅ approved | aabcf0a | n/a | SPEC.md/SPEC.he.md v2 + REVIEW.md (incl. round 2 on decision #2). Values 9/9 by design. |
| C1 implementation review + process audit | ✅ done | (this commit) | n/a | REVIEW.md §7 (C1: must-fix `rankMissionsByProximity`, mount in ChildTabs, Rule-11 Reachability test, degrade matrix) + §8 process audit. Fixed 2 compliance gaps: added README/ROADMAP/TESTS + Capability Check (§0.5) per WORKFLOW.md §240/§196. |
| C1 — FirstContactGate + coaching line + anchored choice + single-focus | ⬜ not started | — | — | M. Reuse pickFirstMission/band/NextTaskCard/useWelcomeBack pattern. Per-childId flag, mark-on-shown. |
| C3 — co-design measurement | ⬜ not started | — | — | S. start_choice_* + buddy_* events; funnel SQL. |
| C2 — age-gated buddy moment | ⬜ not started | — | — | S–M. BuddyNameModal reuse, junior-only. |

## Open for Adi
- Minor decisions §7.4–7.6: teen treatment (choice+focus, no buddy), scope line (D/C out), copy direction (draft → humanizer + Gemini).
- Build gate: `approved, proceed` per chunk (C1 first).

## Notes
- Design docs committed to the package branch; **no PR yet** (opens with C1 code).
- Gate on runtime reach: independent of other packages code-wise; first-contact is auth-gated → Hat-4 for live verify.
