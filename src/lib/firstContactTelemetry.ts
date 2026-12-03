/**
 * firstContactTelemetry — the two co-design events the first-contact moment needs
 * (pkg/child-first-contact C3, SPEC §6). They slot into the activation funnel
 * exactly where it leaks — between child_first_open and first_task_complete:
 *
 *   start_choice_shown — the moment actually rendered for this child (tasks loaded,
 *                        ≥1 mission). A render leaves no other trace, so it must be
 *                        an event (same rationale as insight_viewed). Deduped per
 *                        child per JS session; `variant` = band, `source` = the
 *                        child surface (view_as_child | child_device) so own-device
 *                        (independence) stays separable.
 *   start_choice_made  — the child committed to a mission (`variant` = 'rank_{i}':
 *                        rank_0 = kept the nearest-now default, rank_1/rank_2 =
 *                        swapped) or dismissed (`variant` = 'skipped'). At most once
 *                        per child per session.
 *
 * The payoff is NOT a new event: first_task_complete within 48h (firstWinTelemetry)
 * already records it and is the North Star, so this sub-funnel stays directly
 * comparable to the activation metric.
 *
 * Contract: fire-and-forget, never throws, skips without a family scope. Mirrors
 * firstWinTelemetry / activities entryTelemetry — a module-level Set, not a ref:
 * the gate unmounts on dismiss, so a ref would re-fire on the next remount. The
 * Set lives for the app process (one moment per child per cold start); tomorrow's
 * cold start is a new session, but the per-childId "seen" flag (useFirstContactSeen)
 * stops the moment itself from re-showing.
 */
import { logOnboardingEvent } from './onboardingFunnel';
import type { ChildSurfaceSource } from './firstWinTelemetry';

const shownThisSession = new Set<string>();
const madeThisSession = new Set<string>();

/** Rank index of the chosen mission, or a skip. */
export type StartChoiceVariant = 'rank_0' | 'rank_1' | 'rank_2' | 'skipped';

export function logStartChoiceShown(args: {
  familyId: string | null | undefined;
  childId: string | null | undefined;
  band: 'junior' | 'teen';
  source: ChildSurfaceSource;
}): void {
  const { familyId, childId, band, source } = args;
  if (!familyId || !childId) return;
  if (shownThisSession.has(childId)) return;
  shownThisSession.add(childId);
  void logOnboardingEvent({
    familyId,
    childId,
    eventType: 'start_choice_shown',
    variant: band,
    source,
  });
}

export function logStartChoiceMade(args: {
  familyId: string | null | undefined;
  childId: string | null | undefined;
  variant: StartChoiceVariant;
}): void {
  const { familyId, childId, variant } = args;
  if (!familyId || !childId) return;
  if (madeThisSession.has(childId)) return;
  madeThisSession.add(childId);
  void logOnboardingEvent({
    familyId,
    childId,
    eventType: 'start_choice_made',
    variant,
  });
}

/**
 * Map a chosen mission's rank index to its event variant. Only ever called on a
 * PICK (the skip path passes 'skipped' directly), and missions are capped at
 * MAX_MISSIONS = 3, so the input is 0–2; the clamp to 'rank_2' is a defensive
 * floor that never mislabels a pick as a skip.
 */
export function rankVariant(index: number): StartChoiceVariant {
  if (index <= 0) return 'rank_0';
  if (index === 1) return 'rank_1';
  return 'rank_2';
}

/** Test-only reset. Never call this from app code. */
export function __resetFirstContactTelemetryForTests(): void {
  shownThisSession.clear();
  madeThisSession.clear();
}
