# pkg/next-day-handoff

**Status:** DRAFT spec for Adi (Plan Mode). No code until `approved, proceed`.
**Opened:** 2026-12-01 · **Author:** CC (child-onboarding-ideas session)

## One line
The day-1 routine reminder already fires (#524), but it lands cold and at a guessed time. This package makes it **land straight in View-as-Child** and fire at a **parent-committed time** — the highest-leverage activation increment, mostly reusing shipped code.

## Why
Organic-only, free product → activation *is* the growth engine. ~59% of onboarding finishes evening/night, so the child's first moment must be scheduled for the next day. Deep-linking the reminder into the kid's routine screen is the first-touch fix.

## Files
| File | Role |
|---|---|
| `SPEC.md` | Problem + scope + design + Capability/Values Check + **multi-discipline review** + deps + Adi decisions |
| `ROADMAP.md` | C1 → C3 → C2, stop conditions |
| `TESTS.md` | How to verify a next-day push (the hard part) + Rule 11/12 + parity |
| `SPEC_SYNC.md` | Canonical docs touched |
| `STATUS.md` | Phase tracker |

## Depends on
`pkg/day1-reachability` (#524) merged + its P1 token ask live — else reminders don't send. See SPEC §7.
