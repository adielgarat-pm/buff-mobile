/**
 * notificationResponseBridge (WEB override) — tap a BUFF web-push notification →
 * land on the screen it is about, the browser-equivalent of the native tray tap.
 *
 * Source SPEC: docs/sessions/next-day-handoff/SPEC.md (C1b). Shared core:
 * notificationResponseBridgeCore.ts (same resolver + navigationRef dispatch +
 * hydration gate the native path uses — "unify the signal, split the action").
 *
 * On web the tap is handled by the service worker, not JS. public/service-worker.js
 * `notificationclick` reads the push `data` (the fanout attaches {type, child_id,
 * entity_id} to the web push too — push-notification-fanout ~L590) and hands it
 * to the app one of two ways:
 *   - a window is already open → focus it + postMessage({ __buffNotification: data })
 *   - no window open → openWindow('/?__buffNotif=<json>') (cold open; read here)
 * Either way the SAME core routes it (child_preview → reset into View-as-Child,
 * parent_* → navigate), gated until the onboarded-parent branch is mounted.
 */
import type { PushNotificationData } from './notificationRouter';
import { handleData, startNavFlushWatcher } from './notificationResponseBridgeCore';

const COLD_OPEN_PARAM = '__buffNotif';

let initDone = false;

/**
 * Wire the web-push tap → navigation bridge. Idempotent; call once at app boot.
 * Returns a cleanup fn.
 */
export function initNotificationResponseBridge(): () => void {
  if (initDone) return () => {};
  if (typeof window === 'undefined') return () => {};
  initDone = true;

  const stopWatcher = startNavFlushWatcher();

  // Cold open: the SW opened a new tab at /?__buffNotif=<json> because no window
  // was focused. Read the intent, then strip it so a manual reload doesn't
  // re-route.
  try {
    const url = new URL(window.location.href);
    const raw = url.searchParams.get(COLD_OPEN_PARAM);
    if (raw) {
      const data = JSON.parse(raw) as PushNotificationData;
      handleData(data);
      url.searchParams.delete(COLD_OPEN_PARAM);
      window.history.replaceState({}, '', url.toString());
    }
  } catch (err) {
    if (__DEV__) console.warn('[notificationResponseBridge.web] cold-open parse failed:', err);
  }

  // Warm: the SW focused this already-open window and postMessage'd the intent.
  const onMessage = (event: MessageEvent) => {
    const data = (event.data as { __buffNotification?: PushNotificationData } | null)?.__buffNotification;
    if (data) handleData(data);
  };
  const swc = typeof navigator !== 'undefined' ? navigator.serviceWorker : undefined;
  swc?.addEventListener('message', onMessage);

  return () => {
    stopWatcher();
    swc?.removeEventListener('message', onMessage);
    initDone = false;
  };
}

export { routeActionToNavigation, type NavInstruction } from './notificationResponseBridgeCore';
