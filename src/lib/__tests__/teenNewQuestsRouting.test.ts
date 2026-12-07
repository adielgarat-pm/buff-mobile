/**
 * pkg/teen-new-quests-push — the teen "new quests" push routes to the teen's
 * own side (open-only), mirroring kid_engagement. There is no proven kid-side
 * tray destination yet, so the contract is "open the app" — a teen lands on
 * their HQ. Documented + locked here so a future tray wiring is a deliberate change.
 *
 * Pure: imports only notificationRouter (resolveRouteAction). The RouteAction →
 * NavInstruction half (child_dashboard → op:'none') is covered by the bridge-core
 * suite; importing it here would pull the real Supabase client into jest.
 */
import { resolveRouteAction } from '../notificationRouter';

describe('teen_tasks_added routing', () => {
  it('resolves to child_dashboard (kid side, open-only)', () => {
    expect(resolveRouteAction({ type: 'teen_tasks_added', child_id: 'teen-1' }))
      .toEqual({ kind: 'child_dashboard' });
  });

  it('does not disturb neighbouring kid-recipient types', () => {
    expect(resolveRouteAction({ type: 'kid_engagement' })).toEqual({ kind: 'child_dashboard' });
    expect(resolveRouteAction({ type: 'reward_approved' })).toEqual({ kind: 'child_rewards' });
  });

  it('unknown type stays a noop', () => {
    expect(resolveRouteAction({ type: 'unknown_type' })).toEqual({ kind: 'noop' });
  });
});
