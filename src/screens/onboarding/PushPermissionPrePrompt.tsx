/**
 * PushPermissionPrePrompt — explains push value before the OS dialog.
 *
 * Source SPEC: docs/sessions/fcm-push-notifications/SPEC.md § Phase 2 (parent path).
 *                                                       § Phase 6 (kid path — uses `audience='kid'`)
 *
 * Per OQ-A4: a pre-prompt screen frames the OS permission dialog. Cold prompts
 * get denied ~40-60%; just-in-time + pre-prompt acceptance is ~75% (Google
 * UX research). The screen explains the value in the user's voice:
 *   - Parent voice (Coach, declarative, per IN-2026-05-17-01)
 *   - Kid voice (friend, body-doubling, per IN-2026-05-19-03)
 *
 * The OS permission dialog only fires ONCE. If the user declines, we cannot
 * re-prompt without sending them to system settings. The pre-prompt protects
 * that one chance.
 */

import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';

// 'parent_routine' (pkg/day1-reachability P1) is the onboarding-time ask: it
// promises ONE reminder at the routine's time, which is the value a shared-device
// parent actually wants (the generic 'parent' copy offers them nothing). Body
// interpolates {{task}}.
// 'parent_win' (pkg/parent-coach-push) is the win-anchored re-ask: shown on a
// winning-yesterday dashboard, it offers a heads-up on the kid's good days —
// the concrete benefit at its strongest moment (permission-priming research).
export type PushPromptAudience = 'parent' | 'kid' | 'parent_routine' | 'parent_win';

const DEFAULT_BUDDY_NAME = 'BUDDY';

interface Props {
  visible: boolean;
  audience: PushPromptAudience;
  /** Called when user taps the primary CTA. Caller should call usePushRegistration.register(). */
  onAccept: () => void;
  /** Called when user taps "maybe later". Caller dismisses + remembers to re-prompt later. */
  onDecline: () => void;
  /** Display name (used in kid voice — "{buddy_name} רוצה להזכיר..."). Defaults to BUDDY's default. */
  buddyName?: string;
  /** For 'parent_routine': the first routine task, interpolated into {{task}}. */
  taskName?: string;
}

// Per-audience i18n key namespace. Flat keys live in src/i18n/{he,en}.json.
const KEY_NS: Record<PushPromptAudience, string> = {
  parent: 'pushPrePrompt.parent',
  kid: 'pushPrePrompt.kid',
  parent_routine: 'pushPrePrompt.parentRoutine',
  parent_win: 'pushPrePrompt.parentWin',
};

export const PushPermissionPrePrompt: React.FC<Props> = ({
  visible,
  audience,
  onAccept,
  onDecline,
  buddyName,
  taskName,
}) => {
  const { t } = useTranslation();

  // Voice differs by audience.
  const ns = KEY_NS[audience];
  const titleKey = `${ns}.title`;
  const bodyKey = `${ns}.body`;
  const ctaKey = `${ns}.cta`;
  const dismissKey = `${ns}.dismiss`;

  // The kid body interpolates {{name}}; without a value i18next renders the
  // literal "{{name}}". NotificationGate has no buddy name to pass, so fall back
  // to "BUDDY" — the same name the kid title uses.
  // 'parent_routine' interpolates {{task}}; without a value i18next would render
  // the literal "{{task}}", so fall back to the generic routine phrase.
  const interpolation =
    audience === 'kid'
      ? { name: buddyName || DEFAULT_BUDDY_NAME }
      : audience === 'parent_routine'
        ? { task: taskName || t('pushPrePrompt.parentRoutine.taskFallback') }
        : undefined;

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onDecline}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>{t(titleKey)}</Text>
          <Text style={styles.body}>{t(bodyKey, interpolation)}</Text>

          <TouchableOpacity
            style={[styles.button, styles.primaryButton]}
            onPress={onAccept}
            accessibilityRole="button"
          >
            <Text style={styles.primaryButtonText}>{t(ctaKey)}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.dismissButton}
            onPress={onDecline}
            accessibilityRole="button"
          >
            <Text style={styles.dismissButtonText}>{t(dismissKey)}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(26, 22, 54, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 28,
    width: '100%',
    maxWidth: 380,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 6,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1a1636',
    textAlign: 'center',
    marginBottom: 12,
  },
  body: {
    fontSize: 16,
    color: '#4a4258',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  button: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  primaryButton: {
    backgroundColor: '#8b5cf6',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  dismissButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  dismissButtonText: {
    color: '#7c6f97',
    fontSize: 14,
  },
});
