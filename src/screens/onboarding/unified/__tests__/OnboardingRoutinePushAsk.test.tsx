/**
 * pkg/day1-reachability P1c — the onboarding routine push ask.
 *
 * Asserts: eligibility only on permission 'unknown'; exactly one slot fires per
 * session (primary wins, fallback then no-ops); accept registers + silences the
 * generic modal; decline is quiet; inactive renders nothing.
 */
import { render, act } from '@testing-library/react-native';

let mockPermission = 'unknown';
const mockRegister = jest.fn().mockResolvedValue(true);
const mockMarkDismissed = jest.fn().mockResolvedValue(undefined);
const mockLogEvent = jest.fn();
let mockProps: Record<string, unknown> | null = null;

jest.mock('../../../../contexts/AuthContext', () => ({
  useAuth: () => ({ profile: { id: 'p1' }, familyId: 'fam1' }),
}));
jest.mock('../../../../hooks/usePushRegistration', () => ({
  usePushRegistration: () => ({ permission: mockPermission, register: mockRegister }),
}));
jest.mock('../../../../hooks/usePushPromptDismiss', () => ({
  usePushPromptDismiss: () => ({ isDismissed: false, markDismissed: mockMarkDismissed, loading: false }),
}));
jest.mock('../../../../lib/onboardingFunnel', () => ({ logOnboardingEvent: (...a: unknown[]) => mockLogEvent(...a) }));
jest.mock('../../PushPermissionPrePrompt', () => ({
  PushPermissionPrePrompt: (props: Record<string, unknown>) => { mockProps = props; return null; },
}));

import { OnboardingRoutinePushAsk, __resetOnboardingPushAskForTests } from '../OnboardingRoutinePushAsk';

beforeEach(() => {
  __resetOnboardingPushAskForTests();
  mockPermission = 'unknown';
  mockRegister.mockClear();
  mockMarkDismissed.mockClear();
  mockLogEvent.mockClear();
  mockProps = null;
});

describe('OnboardingRoutinePushAsk', () => {
  it('inactive renders nothing (no hooks, no ask)', () => {
    render(<OnboardingRoutinePushAsk slot="primary" active={false} />);
    expect(mockProps).toBeNull();
  });

  it('shows on permission unknown, with parent_routine voice + task name, and logs the slot', () => {
    render(<OnboardingRoutinePushAsk slot="primary" active taskName="brush teeth" />);
    expect(mockProps).toMatchObject({ visible: true, audience: 'parent_routine', taskName: 'brush teeth' });
    expect(mockLogEvent).toHaveBeenCalledWith(
      expect.objectContaining({ eventType: 'push_funnel_step', source: 'onboarding_ask_shown', variant: 'primary' }),
    );
  });

  it.each(['granted', 'denied', 'unsupported'])('does not show when permission is %s', (p) => {
    mockPermission = p;
    render(<OnboardingRoutinePushAsk slot="primary" active />);
    expect(mockProps).toMatchObject({ visible: false });
    expect(mockLogEvent).not.toHaveBeenCalled();
  });

  it('fires exactly one slot per session: primary wins, fallback then no-ops', () => {
    render(<OnboardingRoutinePushAsk slot="primary" active />);
    expect(mockProps).toMatchObject({ visible: true, audience: 'parent_routine' });
    render(<OnboardingRoutinePushAsk slot="fallback" active />);
    expect(mockProps).toMatchObject({ visible: false }); // guard blocked the fallback
    expect(mockLogEvent).toHaveBeenCalledTimes(1);
  });

  it('accept registers AND marks dismissed (silences the generic modal)', async () => {
    render(<OnboardingRoutinePushAsk slot="primary" active />);
    await act(async () => { await (mockProps!.onAccept as () => Promise<void>)(); });
    expect(mockMarkDismissed).toHaveBeenCalledTimes(1);
    expect(mockRegister).toHaveBeenCalledTimes(1);
    expect(mockProps).toMatchObject({ visible: false });
  });

  it('decline marks dismissed but never registers', () => {
    render(<OnboardingRoutinePushAsk slot="primary" active />);
    act(() => { (mockProps!.onDecline as () => void)(); });
    expect(mockMarkDismissed).toHaveBeenCalledTimes(1);
    expect(mockRegister).not.toHaveBeenCalled();
    expect(mockProps).toMatchObject({ visible: false });
  });
});
