/**
 * notificationResponseBridge (NATIVE / default) — tap a BUFF push in the system
 * tray → land on the screen it is about.
 *
 * Source SPEC: docs/sessions/next-day-handoff/SPEC.md (C1b).
 * Shared core: notificationResponseBridgeCore.ts. Web override:
 * notificationResponseBridge.web.ts (service-worker transport).
 *
 * The gap this closes (REVIEW F6 / IN-2026-12-01-01): `resolveRouteAction` was
 * consumed ONLY by the in-app bell feed, so a tap on the OS notification itself
 * opened the app cold on whatever screen it last showed. The fanout already
 * attaches `{type, child_id, entity_id}` to the Expo push payload
 * (push-notification-fanout ~L590); this wires that tap to the shared resolver.
 *
 * Two native entry points, one dispatch (see core):
 *   - warm/background tap → addNotificationResponseReceivedListener
 *   - cold start (app killed, launched BY the tap) → getLastNotificationResponseAsync
 */
import * as Notifications from 'expo-notifications';
import type { PushNotificationData } from './notificationRouter';
import { handleData, startNavFlushWatcher } from './notificationResponseBridgeCore';

export { routeActionToNavigation, type NavInstruction } from './notificationResponseBridgeCore';

let initDone = false;
let unsubscribers: Array<() => void> = [];

/**
 * Wire the tray-tap → navigation bridge. Idempotent; call once at app boot
 * (NotificationGate mount, next to setupNotifications). Returns a cleanup fn.
 */
export function initNotificationResponseBridge(): () => void {
  if (initDone) return () => {};
  // Defensive: if the response APIs are unavailable (older runtime), skip rather
  // than throw at boot.
  if (
    typeof Notifications.addNotificationResponseReceivedListener !== 'function' ||
    typeof Notifications.getLastNotificationResponseAsync !== 'function'
  ) {
    return () => {};
  }
  initDone = true;

  // Flush a cold-start pending action as the navigator settles / auth branch
  // swaps to the parent app.
  unsubscribers.push(startNavFlushWatcher());

  // Warm / background: user taps a tray notification while the app lives.
  const sub = Notifications.addNotificationResponseReceivedListener((response) => {
    handleData(response?.notification?.request?.content?.data as PushNotificationData | undefined);
  });
  unsubscribers.push(() => sub.remove());

  // Cold start: the app was killed and launched BY the tap. Read the response
  // that started us and enqueue it for when the parent branch mounts.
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
  };
}
