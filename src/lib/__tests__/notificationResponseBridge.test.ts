/**
 * pkg/next-day-handoff C1b — tray-tap → navigation translation.
 *
 * Covers the PURE layer (routeActionToNavigation): every RouteAction kind maps
 * to the right navigationRef instruction. The side-effectful listener wiring and
 * the actual reset/navigate are device-verified (Rule 12), not unit-tested here.
 *
 * The chain under test end-to-end: push data → resolveRouteAction → NavInstruction.
 */
// core transitively imports onboardingFunnel → the supabase client; stub it so
// this pure-routing suite doesn't spin up a real client.
jest.mock('../onboardingFunnel', () => ({ logOnboardingEvent: jest.fn() }));

import { resolveRouteAction } from '../notificationRouter';
import { routeActionToNavigation } from '../notificationResponseBridgeCore';

describe('routeActionToNavigation', () => {
  it('child_preview → reset ParentApp/ParentDashboard carrying previewChildId', () => {
    expect(routeActionToNavigation({ kind: 'child_preview', childId: 'kid-1' })).toEqual({
      op: 'reset',
      name: 'ParentApp',
      params: { screen: 'ParentDashboard', params: { previewChildId: 'kid-1' } },
    });
  });

  it('child_preview with no childId still resets (undefined passes through)', () => {
    expect(routeActionToNavigation({ kind: 'child_preview' })).toEqual({
      op: 'reset',
      name: 'ParentApp',
      params: { screen: 'ParentDashboard', params: { previewChildId: undefined } },
    });
  });

  it('parent_dashboard → navigate ParentApp/ParentDashboard', () => {
    expect(routeActionToNavigation({ kind: 'parent_dashboard', childId: 'k' })).toEqual({
      op: 'navigate',
      name: 'ParentApp',
      params: { screen: 'ParentDashboard' },
    });
  });

  it('parent_tasks → navigate ParentApp/ParentTasks', () => {
    expect(routeActionToNavigation({ kind: 'parent_tasks' })).toEqual({
      op: 'navigate',
      name: 'ParentApp',
      params: { screen: 'ParentTasks' },
    });
  });

  it('parent_rewards → navigate ParentApp/ParentRewards with childId', () => {
    expect(routeActionToNavigation({ kind: 'parent_rewards', childId: 'k', entityId: 'e' })).toEqual({
      op: 'navigate',
      name: 'ParentApp',
      params: { screen: 'ParentRewards', params: { childId: 'k' } },
    });
  });

  it.each(['child_dashboard', 'child_rewards', 'noop'] as const)(
    'kid-side / noop (%s) → none (open-only, deferred)',
    (kind) => {
      expect(routeActionToNavigation({ kind } as never)).toEqual({ op: 'none' });
    },
  );
});

describe('day1 routine reminder — full tray chain', () => {
  it('payload → resolver → reset into View-as-Child for that child', () => {
    const action = resolveRouteAction({ type: 'day1_routine_reminder', child_id: 'kid-7' });
    expect(routeActionToNavigation(action)).toEqual({
      op: 'reset',
      name: 'ParentApp',
      params: { screen: 'ParentDashboard', params: { previewChildId: 'kid-7' } },
    });
  });

  it('a reward push routes to the parent rewards tab, not preview', () => {
    const action = resolveRouteAction({ type: 'reward_redeemed', child_id: 'kid-7', entity_id: 'r1' });
    expect(routeActionToNavigation(action)).toEqual({
      op: 'navigate',
      name: 'ParentApp',
      params: { screen: 'ParentRewards', params: { childId: 'kid-7' } },
    });
  });
});
