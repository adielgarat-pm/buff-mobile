/**
 * OnboardingRoutinePushAsk — pkg/day1-reachability P1.
 *
 * The in-flow notification ask, in the parent's voice, promising ONE reminder
 * at the routine's time (audience='parent_routine'). Two slots:
 *   - PRIMARY  (UStep6, after first_task_complete) — the parent has just watched
 *     the child finish something, so the value is concrete.
 *   - FALLBACK (UStep8 Complete) — for the ~2/7 families who skip the task step
 *     (Kesem stopped before it, Ainur skipped it); without this they'd never be
 *     asked at the contextual moment.
 *
 * A module-level session flag makes EXACTLY ONE slot fire per JS session: a
 * parent who finished the task is asked at the primary slot and NOT again at
 * Complete; a parent who skipped is asked only at the fallback. Reset only on a
 * full reload (= new session), which is intended.
 *
 * On accept/decline we also markDismissed() via the SAME per-profile hook
 * NotificationGate reads, so its generic modal stays quiet — the two asks are
 * mutually exclusive, and this one is strictly better for a shared-device parent.
 *
 * Reuses the tested PushPermissionPrePrompt shell + usePushRegistration plumbing;
 * adds no new permission code. Platform parity is inherited: register() routes
 * to Expo on native and registerWebPush on web; on 'unsupported' (old browser /
 * iOS Safari non-PWA) permission is never 'unknown', so the ask simply never
 * shows and the flow continues.
 */
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { usePushRegistration } from '../../../hooks/usePushRegistration';
import { usePushPromptDismiss } from '../../../hooks/usePushPromptDismiss';
import { logOnboardingEvent } from '../../../lib/onboardingFunnel';
import { PushPermissionPrePrompt } from '../PushPermissionPrePrompt';

// Exactly one onboarding slot asks per JS session. See file header.
let askedThisSession = false;
/** Test-only: reset the once-per-session guard. */
export function __resetOnboardingPushAskForTests(): void {
  askedThisSession = false;
}

export type PushAskSlot = 'primary' | 'fallback';

interface Props {
  slot: PushAskSlot;
  /** The ask is eligible to fire only while this is true (e.g. UStep6 'done'). */
  active: boolean;
  /** First routine task title for {{task}}; omit → generic fallback copy. */
  taskName?: string;
}

/** Inner body — mounts the hooks only when active, to avoid duplicate push
 *  side-effects (last_seen bumps) with the app-root NotificationGate. */
const Ask: React.FC<Omit<Props, 'active'>> = ({ slot, taskName }) => {
  const { profile, familyId } = useAuth() as { profile: { id?: string } | null; familyId: string | null };
  const { permission, permissionChecked, register } = usePushRegistration();
  const { markDismissed } = usePushPromptDismiss(profile?.id ?? null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (askedThisSession) return;
    // `permission` is a placeholder 'unknown' until the OS probe resolves.
    // Acting on it asked parents who had already granted or denied (and the
    // modal covered the UStep8 invite link — PR #530). Wait for the real state.
    if (!permissionChecked) return;
    // Only ask when the OS state is genuinely undecided. 'granted'/'denied'/
    // 'unsupported' all mean there is nothing to ask here.
    if (permission !== 'unknown') return;
    askedThisSession = true;
    setVisible(true);
    void logOnboardingEvent({
      familyId,
      eventType: 'push_funnel_step',
      source: 'onboarding_ask_shown',
      variant: slot,
    });
  }, [permission, permissionChecked, familyId, slot]);

  const handleAccept = async () => {
    setVisible(false);
    await markDismissed(); // suppress NotificationGate's generic modal
    await register();
  };

  const handleDecline = () => {
    setVisible(false);
    void markDismissed();
  };

  return (
    <PushPermissionPrePrompt
      visible={visible}
      audience="parent_routine"
      taskName={taskName}
      onAccept={handleAccept}
      onDecline={handleDecline}
    />
  );
};

export const OnboardingRoutinePushAsk: React.FC<Props> = ({ slot, active, taskName }) =>
  active ? <Ask slot={slot} taskName={taskName} /> : null;
