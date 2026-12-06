/**
 * WelcomeScreen — first screen of the onboarding stack.
 *
 * Layout (top → bottom):
 *  1. BUFF logo (SVG lettermark) + "BUFF" wordmark
 *  2. Headline (welcome.headline)
 *  3. Three value cards with emoji icon, title, description
 *  4. CTA button (welcome.cta)
 *  5. Timer hint text below button (welcome.timer)
 *
 * RTL: text alignment follows I18nManager.isRTL.
 * Logo wrapped in direction:"ltr" so the B lettermark is never mirrored.
 *
 * Logo: assets/BUFF_GLYPH.png — transparent B-bolt glyph (no baked-in tile),
 * set inside a soft lavender "app badge". The old BUFF_LOGO_LAVENDER.png carried
 * an opaque #EDE8FF square that clashed with the #F4F0FA canvas.
 */
import { useCallback, useEffect, useRef } from 'react';
import {
  View, Text, Image, TouchableOpacity,
  ScrollView, StyleSheet, Animated, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { useTranslation } from 'react-i18next';
import { PASTEL_MODE } from '../../theme/modes';
import { VIOLET_PRIMARY, VIOLET_SOFT, MINT_SUCCESS } from '../../theme/palette';
import type { RootStackParamList } from '../../navigation/types';
import { clearOnboardingSnapshot } from '../../navigation/onboardingPersistence';
import { useRTLStyles } from '../../contexts/LanguageContext';
// Web-only native-install CTA. Metro resolves the native stub (renders null) on
// Android/iOS, so this import is inert in the native bundle. This screen is only
// reached by role='parent' onboarding, so no child/View-as-Child session sees it.
import GetTheAppCta from '../../components/install/GetTheAppCta';

type Nav = StackNavigationProp<RootStackParamList, 'Welcome'>;

// ── Design tokens (Pastel — onboarding home base) ────────────────────────────────
const BG          = PASTEL_MODE.canvas;     // #F4F0FA
const ACCENT      = PASTEL_MODE.accent;     // #7C3AED
const TEXT_DARK   = PASTEL_MODE.text;       // #1a1636
const TEXT_MUTED  = PASTEL_MODE.textMuted;  // #6B5B8A
const CARD_BG     = PASTEL_MODE.card;       // #FFFFFF
const CARD_BORDER = PASTEL_MODE.cardBorder; // #E2DAF2

// ── Value card data ────────────────────────────────────────────────────────────
// Each card carries its own accent rail (leading edge) + tinted icon-chip bg.
// Accents stay on-brand: violet / mint / soft-violet. Lime is logo-only (§7.7).
const CARDS = [
  { emoji: '🎮', titleKey: 'welcome.card1.title', descKey: 'welcome.card1.desc', rail: VIOLET_PRIMARY, chipBg: '#EDE7FC' },
  { emoji: '🤝', titleKey: 'welcome.card2.title', descKey: 'welcome.card2.desc', rail: MINT_SUCCESS,   chipBg: '#E3F6EC' },
  { emoji: '🧠', titleKey: 'welcome.card3.title', descKey: 'welcome.card3.desc', rail: VIOLET_SOFT,    chipBg: '#EFEAFB' },
] as const;

// ──────────────────────────────────────────────────────────────────────────────

export default function WelcomeScreen() {
  const navigation   = useNavigation<Nav>();
  const { params }   = useRoute<RouteProp<RootStackParamList, 'Welcome'>>();
  const { t }        = useTranslation();
  const { textAlign, rowDirection } = useRTLStyles();

  const hasNavigated = useRef(false);
  const fadeAnim     = useRef(new Animated.Value(0)).current;

  // Resume: RootNavigator hands us an in-progress-onboarding snapshot (a parent
  // who left mid-wizard, within the 6h TTL). We only offer resume when they got
  // past the first step — resuming to UStep1 with no data is just starting over.
  const snap      = params?.resumeSnapshot ?? null;
  const canResume = !!snap && snap.route !== 'UStep1';
  const resumeName =
    (snap?.params as { childName?: string } | undefined)?.childName?.trim() || null;

  // ── Fade-in on mount ─────────────────────────────────────────────────────────
  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue:         1,
      duration:        500,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  // ── Navigate once (guard against double-fire) ────────────────────────────────
  const goToOnboarding = useCallback(() => {
    if (hasNavigated.current) return;
    hasNavigated.current = true;
    navigation.navigate('UStep1');
  }, [navigation]);

  // Resume where the parent left off: re-enter the exact step with its params.
  const continueSetup = useCallback(() => {
    if (hasNavigated.current || !snap) return;
    hasNavigated.current = true;
    // The snapshot's route/params are a union across the onboarding steps; a
    // single navigate() overload can't express "this route with its own params",
    // so cast the call rather than the individual args (which TS reads as a
    // [never, never] tuple).
    (navigation.navigate as (route: string, params: object) => void)(
      snap.route,
      snap.params as object,
    );
  }, [navigation, snap]);

  // Start over: drop the snapshot so it can't re-appear, then begin fresh.
  const startFresh = useCallback(() => {
    if (hasNavigated.current) return;
    hasNavigated.current = true;
    void clearOnboardingSnapshot();
    navigation.navigate('UStep1');
  }, [navigation]);

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safe}>
      <Animated.View style={[styles.animWrap, { opacity: fadeAnim }]}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >

          {/* ── 1. Logo ──────────────────────────────────────────────────────
              direction:"ltr" wrapper prevents RTL OS pass from mirroring
              the logo image.
          ─────────────────────────────────────────────────────────────────── */}
          <View style={styles.logoLTRWrap as object}>
            <View style={styles.logoBadge}>
              <Image
                source={require('../../../assets/BUFF_GLYPH.png')}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.logoWordmark}>BUFF</Text>
          </View>

          {/* ── 2. Headline ──────────────────────────────────────────────── */}
          <Text style={[styles.headline, { textAlign: 'center' }]}>
            {t('welcome.headline')}
          </Text>

          {/* ── Native-install CTA (web-only; null on native + non-Android) ─ */}
          <GetTheAppCta placement="post-signup" />

          {/* ── 3. Value cards ───────────────────────────────────────────── */}
          <View style={styles.cardsWrap}>
            {CARDS.map((card) => (
              <View
                key={card.titleKey}
                style={[styles.card, { flexDirection: rowDirection, borderStartColor: card.rail }]}
              >
                <View style={[styles.chip, { backgroundColor: card.chipBg }]}>
                  <Text style={styles.cardEmoji}>{card.emoji}</Text>
                </View>
                <View style={styles.cardText}>
                  <Text style={[styles.cardTitle, { textAlign }]}>
                    {t(card.titleKey)}
                  </Text>
                  <Text style={[styles.cardDesc, { textAlign }]}>
                    {t(card.descKey)}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          {/* Shared-computer child join (bug 2026-09-17): on a shared computer the
              parent is already signed in, so a child reaching the web app lands
              here (parent onboarding) with no way to the family-code entry. This
              quiet link routes them to ChildJoin — picking their profile signs the
              child in and swaps the session. Invitation, not a demand (Pillar 2). */}
          <TouchableOpacity
            testID="welcome-child-join"
            style={styles.childJoinLink}
            onPress={() => navigation.navigate('ChildJoin')}
            activeOpacity={0.7}
          >
            <Text style={styles.childJoinText}>{t('welcome.sharedDevice.childJoin')}</Text>
          </TouchableOpacity>

        </ScrollView>

        {/* Pinned footer (UX review 2026-09-24): on 390×664 / 360×560 phones the
            start CTA sat below the fold on the first screen after signup. Same
            pattern as onboarding steps 1–5 (_OnboardingShell): content scrolls,
            the primary action stays on screen. */}
        <View style={styles.footer}>
          {/* ── 4. CTA ───────────────────────────────────────────────────
              Resume path: a parent who left mid-wizard gets an invitation to
              continue (encouraging, never "you abandoned" — Pillar 2), plus a
              quiet "start over". Otherwise the normal single start CTA.
          ─────────────────────────────────────────────────────────────────── */}
          {canResume ? (
            <>
              {resumeName ? (
                <Text style={[styles.resumeHint, { textAlign: 'center' }]}>
                  {t('welcome.resume.title', { name: resumeName })}
                </Text>
              ) : (
                <Text style={[styles.resumeHint, { textAlign: 'center' }]}>
                  {t('welcome.resume.titleGeneric')}
                </Text>
              )}
              <TouchableOpacity
                testID="welcome-resume"
                style={styles.cta}
                onPress={continueSetup}
                activeOpacity={0.85}
              >
                <Text style={styles.ctaText}>{t('welcome.resume.continue')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                testID="welcome-start-fresh"
                style={styles.freshBtn}
                onPress={startFresh}
                activeOpacity={0.7}
              >
                <Text style={styles.freshText}>{t('welcome.resume.fresh')}</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              testID="welcome-cta"
              style={styles.cta}
              onPress={goToOnboarding}
              activeOpacity={0.85}
            >
              <Text style={styles.ctaText}>{t('welcome.cta')}</Text>
            </TouchableOpacity>
          )}
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}

// ──────────────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: {
    flex:            1,
    backgroundColor: BG,
  },
  animWrap: {
    flex: 1,
  },
  footer: {
    paddingHorizontal: 28,
    paddingTop:        12,
    paddingBottom:     16,
    borderTopWidth:    StyleSheet.hairlineWidth,
    borderTopColor:    'rgba(109, 40, 217, 0.12)',
    backgroundColor:   BG,
  },
  scroll: {
    flexGrow:          1,
    justifyContent:    'center',
    alignItems:        'center',
    paddingHorizontal: 28,
    paddingVertical:   32,
  },

  // ── Logo ──────────────────────────────────────────────────────────────────
  logoLTRWrap: {
    alignItems:   'center',
    marginBottom: 30,
    // Native-only: prevents RTL mirroring. RN Web rejects `direction` and warns.
    ...(Platform.OS === 'web' ? null : { direction: 'ltr' as const }),
  },
  // Intentional "app badge": the transparent glyph on a soft lavender tile with a
  // gentle violet lift — replaces the old baked-in square that clashed with canvas.
  logoBadge: {
    width:           88,
    height:          88,
    borderRadius:    26,
    backgroundColor: '#EDE7FC',
    alignItems:      'center',
    justifyContent:  'center',
    shadowColor:     ACCENT,
    shadowOffset:    { width: 0, height: 8 },
    shadowOpacity:   0.16,
    shadowRadius:    16,
    elevation:       4,
  },
  logoImage: {
    width:  58,
    height: 58,
  },
  logoWordmark: {
    color:         ACCENT,
    fontSize:      24,
    fontWeight:    '900',
    letterSpacing: 4,
    marginTop:     12,
  },

  // ── Headline ──────────────────────────────────────────────────────────────
  headline: {
    color:        TEXT_DARK,
    fontSize:     26,
    fontWeight:   '900',
    lineHeight:   34,
    marginBottom: 28,
    paddingHorizontal: 4,
  },

  // ── Value cards ───────────────────────────────────────────────────────────
  cardsWrap: {
    width:        '100%',
    marginBottom: 32,
    gap:          12,
  },
  card: {
    flexDirection:   'row',
    alignItems:      'center',
    backgroundColor: CARD_BG,
    borderRadius:    16,
    borderWidth:     1,
    borderColor:     '#EFEAFB',
    // Accent rail on the leading edge (RTL-aware); colour set per-card inline.
    borderStartWidth: 5,
    paddingVertical:   15,
    paddingHorizontal: 15,
    gap:             13,
    // Soft elevation — Pastel Mode permits subtle depth (BUFF_BRAND §7.3).
    shadowColor:   '#1a1636',
    shadowOffset:  { width: 0, height: 5 },
    shadowOpacity: 0.06,
    shadowRadius:  14,
    elevation:     2,
  },
  // Tinted container that gives the emoji consistent alignment + a designed feel.
  chip: {
    width:          46,
    height:         46,
    borderRadius:   14,
    alignItems:     'center',
    justifyContent: 'center',
  },
  cardEmoji: {
    fontSize:   24,
    lineHeight: 30,
  },
  cardText: {
    flex: 1,
  },
  cardTitle: {
    color:        TEXT_DARK,
    fontSize:     15,
    fontWeight:   '800',
    marginBottom: 3,
  },
  cardDesc: {
    color:      TEXT_MUTED,
    fontSize:   13,
    lineHeight: 19,
  },

  // ── CTA ───────────────────────────────────────────────────────────────────
  cta: {
    width:           '100%',
    backgroundColor: ACCENT,
    borderRadius:    16,
    paddingVertical: 18,
    alignItems:      'center',
  },
  ctaText: {
    color:      '#fff',
    fontSize:   17,
    fontWeight: '900',
  },

  // ── Resume ────────────────────────────────────────────────────────────────
  resumeHint: {
    color:        TEXT_MUTED,
    fontSize:     14,
    lineHeight:   20,
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  freshBtn: {
    marginTop:       10,
    paddingVertical: 12,
    alignItems:      'center',
  },
  freshText: {
    color:              TEXT_MUTED,
    fontSize:           14,
    fontWeight:         '700',
    textDecorationLine: 'underline',
  },

  // ── Shared-computer child join affordance ─────────────────────────────────
  childJoinLink: {
    marginTop:       20,
    paddingVertical: 10,
    alignItems:      'center',
  },
  childJoinText: {
    color:              ACCENT,
    fontSize:           14,
    fontWeight:         '600',
    textAlign:          'center',
    textDecorationLine: 'underline',
  },
});
