/**
 * useFirstContactSeen — per-childId "first-contact moment already shown" flag.
 *
 * pkg/child-first-contact C1. The first-contact co-design moment fires ONCE per
 * child, ever. This hook reads the persisted flag at mount and exposes
 * `markSeen()` to persist it the moment the gate decides to show the moment
 * ("mark-on-shown"). `seen` is read ONCE at mount and deliberately does NOT flip
 * when `markSeen()` runs, so the gate keeps the moment visible for this session
 * and controls its own dismissal — the persisted flag only governs future
 * mounts/launches.
 *
 * Storage: AsyncStorage, key `firstContact.seen.{childId}`. Device-local on
 * purpose — right for the ~65% shared-device case; a child first opening on a
 * different device sees it there once (accepted cross-device gap, SPEC §7.1).
 * AsyncStorage maps to localStorage on web, so Android/Web parity holds with no
 * platform split. (Mirrors useVibeDismiss's per-device flag pattern.)
 *
 * Failure-resilient: a read error defaults to not-seen (the moment is skippable,
 * so one extra show is low-harm and preferable to never igniting); a write error
 * does not roll back and does not re-block the session.
 */
import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface FirstContactSeen {
  /** Persisted value read once at mount. Stays stable across `markSeen()`. */
  seen: boolean;
  /** True until the initial read resolves — gate should render nothing while loading. */
  loading: boolean;
  /** Persist the flag so future mounts/launches skip the moment. Does not flip `seen`. */
  markSeen: () => Promise<void>;
}

export function useFirstContactSeen(childId: string | null): FirstContactSeen {
  // Default `true` (= "assume seen") so the moment never flashes before the
  // async read resolves; the gate also guards on `loading`.
  const [seen, setSeen] = useState(true);
  const [loading, setLoading] = useState(true);

  const storageKey = childId ? `firstContact.seen.${childId}` : null;

  useEffect(() => {
    if (!storageKey) {
      setSeen(true); // no child surface → no moment
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    AsyncStorage.getItem(storageKey)
      .then((value) => {
        if (!cancelled) {
          setSeen(value === '1');
          setLoading(false);
        }
      })
      .catch((err) => {
        console.warn('[useFirstContactSeen] read failed:', err);
        if (!cancelled) {
          setSeen(false); // show once on read failure (skippable, low-harm)
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [storageKey]);

  const markSeen = useCallback(async () => {
    if (!storageKey) return;
    // Deliberately do NOT setSeen(true): the gate stays visible for this session
    // and dismisses itself. We only persist so a future mount skips the moment.
    try {
      await AsyncStorage.setItem(storageKey, '1');
    } catch (err) {
      console.warn('[useFirstContactSeen] write failed:', err);
      // No rollback: the moment was shown. Worst case it shows once more on a
      // later launch — never a block.
    }
  }, [storageKey]);

  return { seen, loading, markSeen };
}
