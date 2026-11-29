/**
 * pkg/day1-reachability P0 — the per-family DB mirror of the push funnel.
 *
 * logPushStep must also write one onboarding_events row per step+status per
 * session (scoped by setPushFunnelScope), and the family id must never reach
 * the Sentry payload.
 */

const mockLog = jest.fn();
jest.mock('../onboardingFunnel', () => ({
  logOnboardingEvent: (...args: unknown[]) => mockLog(...args),
}));

function load() {
  let Sentry: typeof import('@sentry/react-native');
  let mod: typeof import('../pushTelemetry');
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    Sentry = require('@sentry/react-native');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mod = require('../pushTelemetry');
  });
  return { Sentry: Sentry!, ...mod! };
}

const FAMILY = '11111111-2222-3333-4444-555555555555';

beforeEach(() => {
  mockLog.mockClear();
  jest.clearAllMocks();
});

describe('push funnel → onboarding_events mirror', () => {
  test('skips the DB write until a family scope is set', () => {
    const { logPushStep } = load();
    logPushStep('preprompt_shown', { role: 'parent' });
    expect(mockLog).not.toHaveBeenCalled();
  });

  test('writes push_funnel_step with source=step and variant=role:status', () => {
    const { logPushStep, setPushFunnelScope } = load();
    setPushFunnelScope({ familyId: FAMILY, role: 'parent' });
    logPushStep('permission_result', { role: 'parent', platform: 'android', status: 'denied' });

    expect(mockLog).toHaveBeenCalledTimes(1);
    expect(mockLog).toHaveBeenCalledWith({
      familyId: FAMILY,
      eventType: 'push_funnel_step',
      source: 'permission_result',
      variant: 'parent:denied',
    });
  });

  test('fills role from scope for steps logged without one (pushTokens.ts)', () => {
    const { logPushStep, setPushFunnelScope } = load();
    setPushFunnelScope({ familyId: FAMILY, role: 'parent' });
    logPushStep('upsert_token', { platform: 'android', status: 'success' });
    expect(mockLog.mock.calls[0][0].variant).toBe('parent:success');
  });

  test('dedupes per step+status per session; a new status still writes', () => {
    const { logPushStep, setPushFunnelScope } = load();
    setPushFunnelScope({ familyId: FAMILY, role: 'parent' });
    logPushStep('get_token', { status: 'success' });
    logPushStep('get_token', { status: 'success' });
    logPushStep('get_token', { status: 'null' });
    expect(mockLog).toHaveBeenCalledTimes(2);
  });

  test('switching family resets the dedupe', () => {
    const { logPushStep, setPushFunnelScope } = load();
    setPushFunnelScope({ familyId: FAMILY, role: 'parent' });
    logPushStep('preprompt_shown', { role: 'parent' });
    setPushFunnelScope({ familyId: 'other-family', role: 'parent' });
    logPushStep('preprompt_shown', { role: 'parent' });
    expect(mockLog).toHaveBeenCalledTimes(2);
    expect(mockLog.mock.calls[1][0].familyId).toBe('other-family');
  });

  test('family id never reaches Sentry', () => {
    const { Sentry, logPushStep, setPushFunnelScope } = load();
    setPushFunnelScope({ familyId: FAMILY, role: 'parent' });
    logPushStep('get_token', { platform: 'android', status: 'null' });
    const payload = JSON.stringify([
      (Sentry.addBreadcrumb as jest.Mock).mock.calls,
      (Sentry.captureMessage as jest.Mock).mock.calls,
    ]);
    expect(payload).not.toContain(FAMILY);
  });
});
