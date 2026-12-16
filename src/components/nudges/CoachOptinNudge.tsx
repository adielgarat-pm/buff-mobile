/**
 * CoachOptinNudge — win-anchored push opt-in (pkg/parent-coach-push Phase 0).
 *
 * The audit (2026-12-16) found push reaches ~4/118 parents. After the token-mint
 * fix (pushTokens.ts), the biggest remaining lever is WHEN we ask. Permission-
 * priming research (Braze / OneSignal / Airship / CleverTap) and our own data
 * agree: ask right after a concrete benefit the notification will deliver. Our
 * strongest such moment is a kid win — so this fires the push pre-prompt ONLY on
 * a winning-yesterday dashboard, for a parent whose OS permission is still
 * undecided, at most once a week (shares usePushPromptDismiss's per-profile key,
 * so a parent asked at onboarding isn't re-asked here within the week).
 *
 * Routed through the Nudge Manager (one slot, one winner) so it never co-appears
 * with the install / rate nudges. Priority 15: below install (convert a web
 * parent to the native app first — that also fixes their push reach) and above
 * rate (reach beats a rating, and we can only ask push while 'unknown').
 *
 * Parity (CLAUDE.md): register() routes to Expo (native) / registerWebPush
 * (web); on 'unsupported' permission is never undecided, so eligible() is false
 * and the ask never shows. Copy is draft — pending Adi's Gemini/humanizer pass
 * before a release build.
 */
import React, { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { registerNudge, markNudgeDismissed } from '../../lib/nudges/nudgeManager';
import { NUDGE_PRIORITY } from '../../lib/nudges/types';
import { evaluateCoachOptinEligible } from '../../lib/nudges/coachOptinEligible';
import { usePushRegistration } from '../../hooks/usePushRegistration';
import { logPushStep } from '../../lib/pushTelemetry';
import { PushPermissionPrePrompt } from '../../screens/onboarding/PushPermissionPrePrompt';

// Same interval + key namespace as usePushPromptDismiss, so the onboarding ask
// and this one share one "don't re-ask for a week" clock per profile.
const REASK_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;
const dismissKey = (profileId: string) => `pushPrePrompt.dismissedAt.${profileId}`;

/** OS permission is genuinely undecided (the system dialog can still be shown). */
export async function isPermissionUndecided(): Promise<boolean> {
  if (Platform.OS === 'web') {
    try {
      if (typeof window === 'undefined' || !('Notification' in window)) return false;
      return Notification.permission === 'default';
    } catch {
      return false;
    }
  }
  try {
    const { status } = await Notifications.getPermissionsAsync();
    return status === 'undetermined';
  } catch {
    return false;
  }
}

async function recentlyDismissed(profileId: string): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(dismissKey(profileId));
    const ts = raw ? parseInt(raw, 10) : NaN;
    return Number.isFinite(ts) && Date.now() - ts < REASK_INTERVAL_MS;
  } catch {
    return false;
  }
}

async function markPushDismissed(profileId: string): Promise<void> {
  try {
    await AsyncStorage.setItem(dismissKey(profileId), String(Date.now()));
  } catch {
    /* best-effort — worst case the parent sees the ask again next week */
  }
}

interface CoachOptinOptions {
  /** False during view-as-child preview → never ask a kid session. */
  enabled?: boolean;
  /** hasWinningYesterday — the ask fires ONLY while this is true. */
  positiveMoment?: boolean;
  profileId: string | null;
}

/**
 * Register the win-anchored push opt-in with the Nudge Manager. Call once from
 * the parent dashboard, alongside the install/rate registrations. `onDismiss`
 * clears the shared slot (mirrors useRateNudgeRegistration).
 */
export function useCoachOptinNudgeRegistration(
  onDismiss: () => void,
  opts: CoachOptinOptions,
): void {
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;
  const enabledRef = useRef(opts.enabled ?? true);
  enabledRef.current = opts.enabled ?? true;
  const positiveRef = useRef(opts.positiveMoment ?? false);
  positiveRef.current = opts.positiveMoment ?? false;
  const profileRef = useRef(opts.profileId);
  profileRef.current = opts.profileId;

  useEffect(() => {
    registerNudge({
      id: 'coach-optin',
      priority: NUDGE_PRIORITY['coach-optin'],
      eligible: async () => {
        const profileId = profileRef.current;
        if (!profileId) return false;
        const dismissed = await recentlyDismissed(profileId);
        const undecided = await isPermissionUndecided();
        return evaluateCoachOptinEligible({
          enabled: enabledRef.current,
          positiveMoment: positiveRef.current,
          hasProfile: true,
          recentlyDismissed: dismissed,
          permissionUndecided: undecided,
        });
      },
      render: () => (
        <CoachOptinModal profileId={profileRef.current} onClose={() => onDismissRef.current()} />
      ),
    });
  }, []); // register once per mount; refs keep inputs fresh
}

const CoachOptinModal: React.FC<{ profileId: string | null; onClose: () => void }> = ({
  profileId,
  onClose,
}) => {
  const { register } = usePushRegistration();

  useEffect(() => {
    logPushStep('preprompt_shown', { role: 'parent', platform: Platform.OS });
  }, []);

  const finish = async (accepted: boolean) => {
    logPushStep(accepted ? 'preprompt_accepted' : 'preprompt_declined', {
      role: 'parent',
      platform: Platform.OS,
    });
    if (profileId) await markPushDismissed(profileId);
    await markNudgeDismissed(); // start the shared 7-day global nudge cooldown
    onClose();
    if (accepted) await register();
  };

  return (
    <PushPermissionPrePrompt
      visible
      audience="parent_win"
      onAccept={() => {
        void finish(true);
      }}
      onDecline={() => {
        void finish(false);
      }}
    />
  );
};
