/**
 * Pure eligibility for the win-anchored push opt-in (pkg/parent-coach-push).
 *
 * Kept in its own module (no React Native / supabase imports) so it is unit-
 * testable without the app's heavy import chain. The hook in CoachOptinNudge.tsx
 * resolves the async OS/storage reads and passes the resulting booleans here.
 */
export interface CoachOptinEligibilityInput {
  /** False during view-as-child preview → never ask a kid session. */
  enabled: boolean;
  /** hasWinningYesterday — ask ONLY on a genuine win, never a neutral/bad day. */
  positiveMoment: boolean;
  /** A parent profile is loaded. */
  hasProfile: boolean;
  /** The shared per-profile "asked in the last week" flag. */
  recentlyDismissed: boolean;
  /** OS permission is genuinely undecided (the system dialog can still show). */
  permissionUndecided: boolean;
}

export function evaluateCoachOptinEligible(d: CoachOptinEligibilityInput): boolean {
  return (
    d.enabled &&
    d.positiveMoment &&
    d.hasProfile &&
    !d.recentlyDismissed &&
    d.permissionUndecided
  );
}
