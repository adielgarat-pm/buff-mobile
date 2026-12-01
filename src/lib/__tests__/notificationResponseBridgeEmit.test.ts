/**
 * pkg/next-day-handoff C3 — handoff_deeplink_opened fires only when a day-1
 * reminder tap actually dispatches into View-as-Child.
 *
 * Mocks navigationRef (ready + which root branch is mounted) and the event
 * logger, so we can assert the dispatch + the measurement without a device.
 */

// `mock`-prefixed so jest's hoisted factory may close over it.
const mockNav = { route: 'ParentApp' as string, reset: jest.fn(), navigate: jest.fn() };

jest.mock('../../navigation/navigationRef', () => ({
  navigationRef: {
    isReady: () => true,
    reset: (...a: unknown[]) => mockNav.reset(...a),
    navigate: (...a: unknown[]) => mockNav.navigate(...a),
    addListener: () => () => {},
  },
  currentRootRouteName: () => mockNav.route,
}));

jest.mock('../onboardingFunnel', () => ({ logOnboardingEvent: jest.fn() }));

import { handleData, __resetBridgeForTests } from '../notificationResponseBridgeCore';
import { logOnboardingEvent } from '../onboardingFunnel';

const logMock = logOnboardingEvent as jest.Mock;

describe('C3 handoff_deeplink_opened', () => {
  beforeEach(() => {
    __resetBridgeForTests();
    mockNav.route = 'ParentApp';
    mockNav.reset.mockClear();
    mockNav.navigate.mockClear();
    logMock.mockClear();
  });

  it('fires when a day1 reminder tap resets into View-as-Child', () => {
    handleData({ type: 'day1_routine_reminder', child_id: 'kid-1', family_id: 'fam-1' });
    expect(mockNav.reset).toHaveBeenCalledTimes(1);
    expect(logMock).toHaveBeenCalledWith(
      expect.objectContaining({
        eventType: 'handoff_deeplink_opened',
        familyId: 'fam-1',
        childId: 'kid-1',
        source: 'day1_routine_reminder',
      }),
    );
  });

  it('does NOT fire for a non-handoff push (reward routes, but is not a handoff)', () => {
    handleData({ type: 'reward_redeemed', child_id: 'kid-1', family_id: 'fam-1', entity_id: 'r1' });
    expect(mockNav.navigate).toHaveBeenCalledTimes(1); // it still routes
    expect(logMock).not.toHaveBeenCalled();             // but it's not measured here
  });

  it('does NOT fire while the parent branch is not mounted (held, not dispatched)', () => {
    mockNav.route = 'Welcome'; // onboarding/auth branch — ParentApp unregistered
    handleData({ type: 'day1_routine_reminder', child_id: 'kid-1', family_id: 'fam-1' });
    expect(mockNav.reset).not.toHaveBeenCalled();
    expect(logMock).not.toHaveBeenCalled();
  });
});
