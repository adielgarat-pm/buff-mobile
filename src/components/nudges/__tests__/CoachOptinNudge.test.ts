import { evaluateCoachOptinEligible } from '../../../lib/nudges/coachOptinEligible';
import { NUDGE_PRIORITY } from '../../../lib/nudges/types';

describe('evaluateCoachOptinEligible', () => {
  const base = {
    enabled: true,
    positiveMoment: true,
    hasProfile: true,
    recentlyDismissed: false,
    permissionUndecided: true,
  };

  it('fires only when every gate passes', () => {
    expect(evaluateCoachOptinEligible(base)).toBe(true);
  });

  it('never fires off a winning moment (not a neutral/bad day)', () => {
    expect(evaluateCoachOptinEligible({ ...base, positiveMoment: false })).toBe(false);
  });

  it('never fires once OS permission is already decided', () => {
    expect(evaluateCoachOptinEligible({ ...base, permissionUndecided: false })).toBe(false);
  });

  it('respects the weekly re-ask cooldown', () => {
    expect(evaluateCoachOptinEligible({ ...base, recentlyDismissed: true })).toBe(false);
  });

  it('never fires in view-as-child preview', () => {
    expect(evaluateCoachOptinEligible({ ...base, enabled: false })).toBe(false);
  });

  it('never fires without a profile', () => {
    expect(evaluateCoachOptinEligible({ ...base, hasProfile: false })).toBe(false);
  });
});

describe('coach-optin nudge priority', () => {
  it('sits below install (convert to native first) and above rate (reach beats a rating)', () => {
    expect(NUDGE_PRIORITY['coach-optin']).toBeLessThan(NUDGE_PRIORITY.install);
    expect(NUDGE_PRIORITY['coach-optin']).toBeGreaterThan(NUDGE_PRIORITY.rate);
  });
});
