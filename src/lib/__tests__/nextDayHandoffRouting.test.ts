/**
 * pkg/next-day-handoff C1 — the day-1 routine reminder routes into View-as-Child.
 *
 * The reminder's promise is "sit with {child} now, at routine time", so its tap
 * resolves to `child_preview` carrying the child_id. The caller enters preview by
 * passing that id as ParentDashboard's previewChildId param (same seam UStep8 uses).
 */
import { resolveRouteAction } from '../notificationRouter';

describe('day1_routine_reminder routing', () => {
  it('resolves to child_preview for the reminder\'s child', () => {
    expect(resolveRouteAction({ type: 'day1_routine_reminder', child_id: 'kid-1' }))
      .toEqual({ kind: 'child_preview', childId: 'kid-1' });
  });

  it('passes through a missing child_id as undefined (no crash)', () => {
    expect(resolveRouteAction({ type: 'day1_routine_reminder' }))
      .toEqual({ kind: 'child_preview', childId: undefined });
  });

  it('does not affect other types', () => {
    expect(resolveRouteAction({ type: 'kid_engagement' })).toEqual({ kind: 'child_dashboard' });
    expect(resolveRouteAction({ type: 'unknown_type' })).toEqual({ kind: 'noop' });
  });
});
