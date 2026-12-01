/**
 * navigationRef — the app-wide handle on the single NavigationContainer.
 *
 * Created here (not in RootNavigator) so non-React code — the notification
 * response bridge (src/lib/notificationResponseBridge.ts) — can drive
 * navigation without a hook. Attached via `ref={navigationRef}` on the one
 * <NavigationContainer> in RootNavigator.
 *
 * The container is keyed by auth identity and remounts on sign-in/out;
 * createNavigationContainerRef re-binds across those remounts (isReady() is
 * briefly false during the swap — callers must check it).
 */
import { createNavigationContainerRef } from '@react-navigation/native';
import type { RootStackParamList } from './types';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

/**
 * Name of the currently-mounted ROOT route (the auth branch RootNavigator chose:
 * 'ParentApp', 'ChildApp', 'Welcome', 'Landing', …), or null if the navigator
 * is not ready. The response bridge uses this to refuse dispatching a parent-app
 * deep link while the auth/child branch is mounted (where 'ParentApp' is not a
 * registered route and a reset would throw).
 */
export function currentRootRouteName(): string | null {
  if (!navigationRef.isReady()) return null;
  const state = navigationRef.getRootState();
  if (!state) return null;
  return state.routes[state.index]?.name ?? null;
}
