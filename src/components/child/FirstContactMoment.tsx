/**
 * FirstContactMoment — the presentational first-contact co-design overlay
 * (pkg/child-first-contact C1d). Pure/controlled: no data fetching, no storage,
 * no theme lookup — the FirstContactGate container feeds it `missions`, the
 * child's name, the band and a palette, and handles seen-flag + task loading.
 *
 * The one moment the screen is the child's: they choose what to start with.
 *   - A dismissible parent coaching line (invitation, not a gate).
 *   - A header in the child's register ("Your pick." junior / "Your call." teen).
 *   - The ranked missions: rank[0] is the pre-highlighted anchor; the rest carry
 *     an "Or this one" label. Tapping a card MOVES the highlight (visible
 *     consequence); tapping the already-highlighted card (it shows a → start
 *     affordance) COMMITS via onPick. A corner × skips the whole thing.
 *
 * No buddy moment here — that is C2, junior-only. Teens never see a buddy.
 * Copy is the approved §7.1 direction via i18n (firstContact.*); the only
 * non-string affordances are the × (skip) and → (start) glyphs, labelled for
 * a11y with common.close / the mission title.
 */
import { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

export interface FirstContactMission {
  id: string;
  title: string;
}

export interface FirstContactPalette {
  backdrop: string;
  sheetBg: string;
  headerText: string;
  coachingText: string;
  cardBg: string;
  cardSelectedBg: string;
  cardSelectedBorder: string;
  cardText: string;
  optionText: string;
  startGlyph: string;
  skipText: string;
}

interface Props {
  childName: string | null;
  band: 'junior' | 'teen';
  /** Ranked missions; [0] is the pre-highlighted default. May be empty. */
  missions: FirstContactMission[];
  palette: FirstContactPalette;
  /** The child committed to a mission to start with. */
  onPick: (missionId: string) => void;
  /** The child (or parent) dismissed the moment without choosing. */
  onSkip: () => void;
}

export default function FirstContactMoment({
  childName,
  band,
  missions,
  palette,
  onPick,
  onSkip,
}: Props) {
  const { t } = useTranslation();
  const [selectedId, setSelectedId] = useState<string | null>(missions[0]?.id ?? null);
  const [coachingDismissed, setCoachingDismissed] = useState(false);

  const header =
    band === 'teen'
      ? t('firstContact.choiceHeader.teen')
      : t('firstContact.choiceHeader.junior');

  const handleCardPress = (id: string) => {
    if (id === selectedId) {
      onPick(id); // second tap on the highlighted card = commit
    } else {
      setSelectedId(id); // first tap = move the highlight (visible consequence)
    }
  };

  return (
    <View style={[styles.fill, { backgroundColor: palette.backdrop }]} testID="first-contact-moment">
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.sheet, { backgroundColor: palette.sheetBg }]}>
          <TouchableOpacity
            style={styles.skip}
            onPress={onSkip}
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            testID="first-contact-skip"
          >
            <Text style={[styles.skipGlyph, { color: palette.skipText }]}>×</Text>
          </TouchableOpacity>

          {!coachingDismissed && !!childName && (
            <View style={styles.coachingRow}>
              <Text
                style={[styles.coaching, { color: palette.coachingText }]}
                testID="first-contact-coaching"
              >
                {t('firstContact.coachingLine', { name: childName })}
              </Text>
              <TouchableOpacity
                onPress={() => setCoachingDismissed(true)}
                accessibilityRole="button"
                accessibilityLabel={t('common.close')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                testID="first-contact-coaching-dismiss"
              >
                <Text style={[styles.coachingDismiss, { color: palette.coachingText }]}>×</Text>
              </TouchableOpacity>
            </View>
          )}

          {missions.length > 0 && (
            <Text style={[styles.header, { color: palette.headerText }]} testID="first-contact-header">
              {header}
            </Text>
          )}

          {missions.map((m, i) => {
            const isSelected = m.id === selectedId;
            return (
              <TouchableOpacity
                key={m.id}
                testID={`first-contact-mission-${m.id}`}
                onPress={() => handleCardPress(m.id)}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={m.title}
                accessibilityHint={isSelected ? t('common.close') : undefined}
                style={[
                  styles.card,
                  {
                    backgroundColor: isSelected ? palette.cardSelectedBg : palette.cardBg,
                    borderColor: isSelected ? palette.cardSelectedBorder : 'transparent',
                  },
                ]}
              >
                <View style={styles.cardBody}>
                  {i > 0 && !isSelected && (
                    <Text style={[styles.option, { color: palette.optionText }]}>
                      {t('firstContact.swap')}
                    </Text>
                  )}
                  <Text
                    style={[
                      styles.cardTitle,
                      { color: palette.cardText, fontWeight: isSelected ? '700' : '500' },
                    ]}
                    numberOfLines={2}
                  >
                    {m.title}
                  </Text>
                </View>
                {isSelected && (
                  <Text style={[styles.startGlyph, { color: palette.startGlyph }]}>→</Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 100,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  sheet: {
    borderRadius: 20,
    padding: 24,
    paddingTop: 36,
  },
  skip: {
    position: 'absolute',
    top: 8,
    right: 10,
    padding: 6,
  },
  skipGlyph: {
    fontSize: 26,
    lineHeight: 26,
    fontWeight: '400',
  },
  coachingRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 18,
  },
  coaching: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    fontStyle: 'italic',
  },
  coachingDismiss: {
    fontSize: 18,
    lineHeight: 20,
    fontWeight: '600',
  },
  header: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 16,
  },
  card: {
    borderRadius: 14,
    borderWidth: 2,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardBody: {
    flex: 1,
  },
  option: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  cardTitle: {
    fontSize: 16,
  },
  startGlyph: {
    fontSize: 24,
    fontWeight: '800',
  },
});
