/**
 * firstContactTelemetry — guards the two co-design events (pkg/child-first-contact
 * C3): a once-per-child/session start_choice_shown, and a once-per-child/session
 * start_choice_made (pick rank or skip). Both fire-and-forget, both skip without
 * a family scope.
 */
const mockLog = jest.fn();
jest.mock('../onboardingFunnel', () => ({ logOnboardingEvent: (a: unknown) => mockLog(a) }));

import {
  logStartChoiceShown,
  logStartChoiceMade,
  rankVariant,
  __resetFirstContactTelemetryForTests,
} from '../firstContactTelemetry';

beforeEach(() => {
  jest.clearAllMocks();
  __resetFirstContactTelemetryForTests();
});

describe('logStartChoiceShown', () => {
  it('logs start_choice_shown once per child per session, with band + source', () => {
    logStartChoiceShown({ familyId: 'f1', childId: 'c1', band: 'junior', source: 'view_as_child' });
    logStartChoiceShown({ familyId: 'f1', childId: 'c1', band: 'junior', source: 'view_as_child' });
    expect(mockLog).toHaveBeenCalledTimes(1);
    expect(mockLog).toHaveBeenCalledWith({
      familyId: 'f1', childId: 'c1', eventType: 'start_choice_shown', variant: 'junior', source: 'view_as_child',
    });
  });

  it('keeps separate children independent', () => {
    logStartChoiceShown({ familyId: 'f1', childId: 'c1', band: 'junior', source: 'child_device' });
    logStartChoiceShown({ familyId: 'f1', childId: 'c2', band: 'teen', source: 'child_device' });
    expect(mockLog).toHaveBeenCalledTimes(2);
  });

  it('skips without a family or child (RLS needs a scope; never burns the dedupe)', () => {
    logStartChoiceShown({ familyId: null, childId: 'c1', band: 'junior', source: 'child_device' });
    logStartChoiceShown({ familyId: 'f1', childId: null, band: 'junior', source: 'child_device' });
    expect(mockLog).not.toHaveBeenCalled();
    // the null-family attempt must not have marked c1 as shown
    logStartChoiceShown({ familyId: 'f1', childId: 'c1', band: 'junior', source: 'child_device' });
    expect(mockLog).toHaveBeenCalledTimes(1);
  });
});

describe('logStartChoiceMade', () => {
  it('logs start_choice_made once per child per session, with the variant', () => {
    logStartChoiceMade({ familyId: 'f1', childId: 'c1', variant: 'rank_1' });
    logStartChoiceMade({ familyId: 'f1', childId: 'c1', variant: 'rank_0' });
    expect(mockLog).toHaveBeenCalledTimes(1);
    expect(mockLog).toHaveBeenCalledWith({
      familyId: 'f1', childId: 'c1', eventType: 'start_choice_made', variant: 'rank_1',
    });
  });

  it('records a skip as its own variant', () => {
    logStartChoiceMade({ familyId: 'f1', childId: 'c1', variant: 'skipped' });
    expect(mockLog).toHaveBeenCalledWith({
      familyId: 'f1', childId: 'c1', eventType: 'start_choice_made', variant: 'skipped',
    });
  });

  it('skips without a family or child', () => {
    logStartChoiceMade({ familyId: null, childId: 'c1', variant: 'rank_0' });
    logStartChoiceMade({ familyId: 'f1', childId: null, variant: 'rank_0' });
    expect(mockLog).not.toHaveBeenCalled();
  });
});

describe('rankVariant', () => {
  it('maps the pick index to its rank variant, clamped to the top rank', () => {
    expect(rankVariant(0)).toBe('rank_0');
    expect(rankVariant(1)).toBe('rank_1');
    expect(rankVariant(2)).toBe('rank_2');
    expect(rankVariant(5)).toBe('rank_2'); // defensive floor — never a skip
    expect(rankVariant(-1)).toBe('rank_0');
  });
});
