/**
 * FirstContactGate — container for the first-contact co-design moment
 * (pkg/child-first-contact C1e). Mounted once in ChildTabs (the single child-app
 * root where child_first_open fires), it decides whether to show the moment and
 * feeds FirstContactMoment its data.
 *
 * Outer/inner split on purpose: the outer gate reads only the lightweight
 * per-childId "seen" flag; the heavy data subtree (useChildData → Supabase) is
 * mounted ONLY when the moment could actually show. A child who has already seen
 * it, or a non-child surface, pays nothing.
 *
 * Mark-on-shown fires once the moment is genuinely about to render (tasks loaded
 * AND at least one mission exists), so an unmount mid-load never burns the
 * one-shot on a child who saw nothing. Everything here is RN + context +
 * AsyncStorage — identical on Android and Web (no platform split).
 */
import { useEffect, useState } from 'react';
import { useChildTheme } from '../../contexts/ThemeContext';
import { useChildData } from '../../hooks/useChildProgress';
import { useAppSettings } from '../../hooks/useAppSettings';
import { useFirstContactSeen } from '../../hooks/useFirstContactSeen';
import { isWeekendToday } from '../../utils/schoolDay';
import { isTaskVisibleToday } from '../../utils/taskSchedule';
import { rankMissionsByProximity } from '../../screens/onboarding/unified/pickFirstMission';
import FirstContactMoment, {
  type FirstContactMission,
  type FirstContactPalette,
} from './FirstContactMoment';

/** Default + up to two "Or this one" options. */
const MAX_MISSIONS = 3;

interface Props {
  childId: string | null;
  childName: string | null;
  band: 'junior' | 'teen';
}

export default function FirstContactGate({ childId, childName, band }: Props) {
  const { seen, loading, markSeen } = useFirstContactSeen(childId);

  // Gate BEFORE the expensive subtree: no child surface, still loading the flag,
  // or already seen → render (and fetch) nothing.
  if (!childId || loading || seen) return null;

  return (
    <FirstContactGateInner
      childId={childId}
      childName={childName}
      band={band}
      markSeen={markSeen}
    />
  );
}

interface InnerProps {
  childId: string;
  childName: string | null;
  band: 'junior' | 'teen';
  markSeen: () => Promise<void>;
}

function FirstContactGateInner({ childId, childName, band, markSeen }: InnerProps) {
  const T = useChildTheme();
  const { settings } = useAppSettings();
  const { tasks, loading: tasksLoading } = useChildData(childId);
  const [dismissed, setDismissed] = useState(false);

  const isWeekend = isWeekendToday(settings?.friday_enabled ?? false);
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const missions: FirstContactMission[] = rankMissionsByProximity(
    tasks.filter((t) => isTaskVisibleToday(t, isWeekend) && !t.completed),
    nowMinutes,
  )
    .slice(0, MAX_MISSIONS)
    .map((t) => ({ id: t.id, title: t.title }));

  // The moment is meaningful only with at least one mission to choose; with zero
  // we show nothing and do NOT mark seen, so a later open (when a task is
  // visible) still gets the one-shot.
  const canShow = !dismissed && !tasksLoading && missions.length >= 1;

  useEffect(() => {
    if (canShow) void markSeen(); // mark-on-shown — persists for future launches
  }, [canShow, markSeen]);

  if (!canShow) return null;

  const palette: FirstContactPalette = {
    backdrop: 'rgba(0,0,0,0.55)',
    sheetBg: T.card,
    headerText: T.foreground,
    coachingText: T.mutedForeground,
    cardBg: T.muted,
    cardSelectedBg: T.card,
    cardSelectedBorder: T.accentText,
    cardText: T.foreground,
    optionText: T.mutedForeground,
    startGlyph: T.accentText,
    skipText: T.mutedForeground,
  };

  return (
    <FirstContactMoment
      childName={childName}
      band={band}
      missions={missions}
      palette={palette}
      // v1: the pick is ephemeral — committing or skipping closes the moment and
      // leaves the child on their dashboard (its own next-task card takes over).
      // Driving the dashboard highlight from the pick is a deferred follow-up.
      onPick={() => setDismissed(true)}
      onSkip={() => setDismissed(true)}
    />
  );
}
