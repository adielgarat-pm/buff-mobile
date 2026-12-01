/**
 * notificationResponseBridgeCore — platform-agnostic heart of the push-tap →
 * navigation bridge. No expo-notifications, no service-worker, no Platform: just
 * "a routing data payload came in → drive navigationRef to the right screen".
 *
 * The transports are platform-split and feed this core the same `{type, child_id,
 * entity_id}` payload (the fanout attaches it to BOTH the Expo push and the web
 * push — push-notification-fanout/index.ts ~L590):
 *   - native: notificationResponseBridge.ts (expo response listener + cold start)
 *   - web:    notificationResponseBridge.web.ts (SW postMessage + URL param)
 *
 * Source SPEC: docs/sessions/next-day-handoff/SPEC.md (C1b).
 */
import { resolveRouteAction, type PushNotificationData, type RouteAction } from './notificationRouter';
import { navigationRef, currentRootRouteName } from '../navigation/navigationRef';
import { logOnboardingEvent } from './onboardingFunnel';

/**
 * A resolved navigation instruction — the pure translation of a RouteAction into
 * "how to drive navigationRef". Exported for unit tests (the dispatch itself is
 * device/browser-verified, Rule 12).
 *
 *   - reset:    replace the root with ParentApp settled on the target tab. Used
 *               for child_preview, mirroring UStep8_Complete's shared-device
 *               handoff byte-for-byte ("reset first, preview second — the
 *               viewMode tree-swap only works once settled on ParentApp").
 *   - navigate: push into the already-mounted ParentApp (parent_* kinds),
 *               mirroring NotificationFeedScreen's proven switch.
 *   - none:     no proven tray destination yet (kid-side child_dashboard /
 *               child_rewards, or noop) — open the app, route nowhere.
 */
export type NavInstruction =
  | {
      op: 'reset';
      name: 'ParentApp';
      params: { screen: 'ParentDashboard'; params: { previewChildId?: string } };
    }
  | {
      op: 'navigate';
      name: 'ParentApp';
      params:
        | { screen: 'ParentDashboard' }
        | { screen: 'ParentTasks' }
        | { screen: 'ParentRewards'; params: { childId?: string } };
    }
  | { op: 'none' };

/**
 * Pure: RouteAction → NavInstruction. Side-effect free, fully unit-testable.
 */
export function routeActionToNavigation(action: RouteAction): NavInstruction {
  switch (action.kind) {
    case 'child_preview':
      return {
        op: 'reset',
        name: 'ParentApp',
        params: { screen: 'ParentDashboard', params: { previewChildId: action.childId } },
      };
    case 'parent_dashboard':
      return { op: 'navigate', name: 'ParentApp', params: { screen: 'ParentDashboard' } };
    case 'parent_tasks':
      return { op: 'navigate', name: 'ParentApp', params: { screen: 'ParentTasks' } };
    case 'parent_rewards':
      return {
        op: 'navigate',
        name: 'ParentApp',
        params: { screen: 'ParentRewards', params: { childId: action.childId } },
      };
    // Kid-side + noop: no tray destination wired yet. Open-only (today's behavior).
    case 'child_dashboard':
    case 'child_rewards':
    case 'noop':
    default:
      return { op: 'none' };
  }
}

/** Every instruction this bridge dispatches targets the onboarded-parent branch. */
function requiresParentApp(instr: NavInstruction): boolean {
  return instr.op === 'reset' || instr.op === 'navigate';
}

// How long a cold-start action waits for the parent branch to mount before we
// give up (fail-open). Generous: a cold launch resolves auth + children first.
const PENDING_TTL_MS = 10_000;

let pending: NavInstruction | null = null;
let pendingSince = 0;
// C3: the measurement event to fire IF/when the pending instruction actually
// dispatches (set only for a day1_routine_reminder handoff; null otherwise).
let pendingEvent: { familyId?: string; childId?: string } | null = null;

/** Clear the pending instruction + its deferred event together. */
function clearPending(): void {
  pending = null;
  pendingEvent = null;
}

/**
 * Attempt to dispatch the pending instruction. Returns true when it was
 * dispatched (or discarded), false when it is still waiting for the parent
 * branch to mount.
 */
export function flush(): boolean {
  if (!pending) return true;

  // Expired → drop it; the app stays where it opened (never worse than today).
  if (Date.now() - pendingSince > PENDING_TTL_MS) {
    clearPending();
    return true;
  }

  const instr = pending;
  if (instr.op === 'none') {
    clearPending();
    return true;
  }

  if (!navigationRef.isReady()) return false;

  // Parent-app deep links only fire once the onboarded-parent branch is the
  // mounted root — otherwise 'ParentApp' is not a registered route (auth/child
  // branch) and reset/navigate would throw.
  if (requiresParentApp(instr) && currentRootRouteName() !== 'ParentApp') {
    return false;
  }

  try {
    if (instr.op === 'reset') {
      navigationRef.reset({ index: 0, routes: [{ name: instr.name, params: instr.params }] });
    } else if (instr.op === 'navigate') {
      navigationRef.navigate(instr.name, instr.params);
    }
  } catch (err) {
    if (__DEV__) console.warn('[notificationResponseBridge] dispatch failed:', err);
  }
  // C3: the deep-link actually landed — fire the handoff event now (not at tap
  // time: a dropped/expired action never reaches here, so the event means
  // "preview entered", per SPEC). Fire-and-forget; never blocks navigation.
  if (pendingEvent) {
    void logOnboardingEvent({
      familyId: pendingEvent.familyId,
      eventType: 'handoff_deeplink_opened',
      childId: pendingEvent.childId,
      source: 'day1_routine_reminder',
    });
  }
  clearPending();
  return true;
}

/** Resolve a raw push data payload and enqueue + try to flush. */
export function handleData(data: PushNotificationData | undefined): void {
  if (!data) return;
  const action = resolveRouteAction(data ?? {});
  const instr = routeActionToNavigation(action);
  if (instr.op === 'none') return; // nothing to route — leave the app where it is
  pending = instr;
  pendingSince = Date.now();
  // Only the day1 routine reminder is a measured handoff (C3). Other types route
  // but aren't part of this funnel.
  pendingEvent = data.type === 'day1_routine_reminder'
    ? { familyId: data.family_id, childId: data.child_id }
    : null;
  flush();
}

/**
 * Subscribe to navigation-state changes so a cold-start pending action is
 * flushed the moment the parent branch mounts (auth + children settle). Shared
 * by both transports. Returns an unsubscribe fn.
 */
export function startNavFlushWatcher(): () => void {
  return navigationRef.addListener('state', () => {
    flush();
  });
}

/** Test-only reset of module state. */
export function __resetBridgeForTests(): void {
  clearPending();
  pendingSince = 0;
}
