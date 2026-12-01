/**
 * notificationResponseBridge — tap a BUFF push in the system tray → land on the
 * screen the push is about.
 *
 * Source SPEC: docs/sessions/next-day-handoff/SPEC.md (C1b).
 *
 * The gap this closes (REVIEW F6 / IN-2026-12-01-01): `resolveRouteAction` was
 * consumed ONLY by the in-app bell feed (NotificationFeedScreen). No listener
 * reacted to a tap on the OS notification itself, so every push — day-1 routine
 * reminder, SOS, reward, activation nudge — opened the app cold on whatever
 * screen it last showed. This wires the tray tap to the same resolver via
 * navigationRef.
 *
 * Two entry points, one dispatch:
 *   - warm/background tap → addNotificationResponseReceivedListener
 *   - cold start (app was killed, launched BY the tap) → getLastNotificationResponseAsync
 *
 * Hydration gate: on cold start the tap fires before auth + children hydrate.
 * We never dispatch a parent-app deep link until the ONBOARDED-PARENT branch is
 * the mounted root (currentRootRouteName() === 'ParentApp') — RootNavigator only
 * mounts that branch once children are loaded, which is exactly what the
 * ParentDashboard previewChildId consumer (ParentDashboardScreen ~L591) needs.
 * A pending action is flushed on every nav-state change and dropped after a
 * bounded wall-clock wait (fail-open: the app just stays where it opened — i.e.
 * today's behavior, never worse).
 *
 * Platform: NATIVE path. Web push-response routing lives in the service worker
 * (public/service-worker.js), a separate mechanism — flagged as the parity
 * follow-up (needs web-push end-to-end verification), not built here.
 */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { resolveRouteAction, type PushNotificationData, type RouteAction } from './notificationRouter';
import { navigationRef, currentRootRouteName } from '../navigation/navigationRef';

/**
 * A resolved navigation instruction — the pure translation of a RouteAction into
 * "how to drive navigationRef". Exported for unit tests (the dispatch itself is
 * device-verified, Rule 12).
 *
 *   - reset:    replace the root with ParentApp settled on the target tab. Used
 *               for child_preview, mirroring UStep8_Complete's shared-device
 *               handoff byte-for-byte ("reset first, preview second — the
 *               viewMode tree-swap only works once settled on ParentApp").
 *   - navigate: push into the already-mounted ParentApp (parent_* kinds),
 *               mirroring NotificationFeedScreen's proven switch.
 *   - none:     no proven tray destination yet (kid-side child_dashboard /
 *               child_rewards, or noop) — open the app, route nowhere. Kid-side
 *               tray deep-linking is deferred (own branch + device check).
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

/**
 * Attempt to dispatch the pending instruction. Returns true when it was
 * dispatched (or discarded), false when it is still waiting for the parent
 * branch to mount.
 */
function flush(): boolean {
  if (!pending) return true;

  // Expired → drop it; the app stays where it opened (never worse than today).
  if (Date.now() - pendingSince > PENDING_TTL_MS) {
    pending = null;
    return true;
  }

  const instr = pending;
  if (instr.op === 'none') {
    pending = null;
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
  pending = null;
  return true;
}

/** Resolve a raw push data payload and enqueue + try to flush. */
function handleData(data: PushNotificationData | undefined): void {
  if (!data) return;
  const action = resolveRouteAction(data ?? {});
  const instr = routeActionToNavigation(action);
  if (instr.op === 'none') return; // nothing to route — leave the app where it is
  pending = instr;
  pendingSince = Date.now();
  flush();
}

let initDone = false;
let unsubscribers: Array<() => void> = [];

/**
 * Wire the tray-tap → navigation bridge. Idempotent; call once at app boot
 * (NotificationGate mount, next to setupNotifications). Returns a cleanup fn.
 *
 * No-op on web: expo-notifications' response APIs are native; web push-response
 * routing is the service-worker follow-up (see file header).
 */
export function initNotificationResponseBridge(): () => void {
  if (initDone) return () => {};
  if (Platform.OS === 'web') return () => {};
  // Defensive: if the response APIs are unavailable (older runtime / web shim),
  // skip rather than throw at boot.
  if (
    typeof Notifications.addNotificationResponseReceivedListener !== 'function' ||
    typeof Notifications.getLastNotificationResponseAsync !== 'function'
  ) {
    return () => {};
  }
  initDone = true;

  // 1) Warm / background: user taps a tray notification while the app lives.
  const sub = Notifications.addNotificationResponseReceivedListener((response) => {
    handleData(response?.notification?.request?.content?.data as PushNotificationData | undefined);
  });
  unsubscribers.push(() => sub.remove());

  // 2) Flush a cold-start pending action as the navigator settles / auth branch
  // swaps to the parent app.
  const navSub = navigationRef.addListener('state', () => {
    flush();
  });
  unsubscribers.push(() => navSub());

  // 3) Cold start: the app was killed and launched BY the tap. Read the
  // response that started us and enqueue it for when the parent branch mounts.
  Notifications.getLastNotificationResponseAsync()
    .then((response) => {
      handleData(response?.notification?.request?.content?.data as PushNotificationData | undefined);
    })
    .catch((err) => {
      if (__DEV__) console.warn('[notificationResponseBridge] cold-start read failed:', err);
    });

  return () => {
    unsubscribers.forEach((u) => u());
    unsubscribers = [];
    initDone = false;
    pending = null;
  };
}

/** Test-only reset of module state. */
export function __resetBridgeForTests(): void {
  pending = null;
  pendingSince = 0;
  initDone = false;
  unsubscribers = [];
}
