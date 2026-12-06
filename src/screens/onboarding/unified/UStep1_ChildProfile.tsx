import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import LanguagePicker from '../../../components/LanguagePicker';
import BirthMonthField, { BirthMonthYear } from '../../../components/BirthMonthField';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { useTranslation } from 'react-i18next';
import type { RootStackParamList } from '../../../navigation/types';
import OnboardingShell from '../_OnboardingShell';
import { PARENT_THEME as T } from '../../../theme';
import type { Gender } from './onboardingData';
import { ageGroupFromMonthYear, toBirthDateISO } from '../../../lib/ageGroup';
import { useAuth } from '../../../contexts/AuthContext';
import { useStepReachedLog } from '../../../hooks/useStepReachedLog';
import { useRTLStyles } from '../../../contexts/LanguageContext';
import { supabase } from '../../../integrations/supabase/client';

type Nav   = StackNavigationProp<RootStackParamList, 'UStep1'>;
type Route = RouteProp<RootStackParamList, 'UStep1'>;

const GENDERS: { value: Gender; labelKey: string }[] = [
  { value: 'boy',   labelKey: 'onboarding.gender.boy'   },
  { value: 'girl',  labelKey: 'onboarding.gender.girl'  },
  { value: 'other', labelKey: 'onboarding.gender.other' },
];

export default function UStep1_ChildProfile() {
  const navigation = useNavigation<Nav>();
  const { params }  = useRoute<Route>();
  const { t, i18n } = useTranslation();
  const { isRTL }   = useRTLStyles();
  const { user, profile, refreshProfile, familyId } = useAuth();

  // Funnel: parent reached the first data-entry step. Once per family per session.
  useStepReachedLog('1_child_profile', familyId);

  // Empty-state re-entry: attach the flow to an existing child instead of
  // creating a new profile. prefillName seeds the name field; existingChildId
  // threads through to UStep5 which then skips the profile insert.
  const existingChildId = params?.existingChildId;

  // Determine if we need to collect the parent's name
  // (missing or looks like an email address / placeholder)
  const existingName = profile?.display_name ?? '';
  const nameIsEmail  = existingName.includes('@');
  const needsParentName = !existingName || nameIsEmail;

  const [parentName,      setParentName]     = useState(needsParentName ? '' : existingName);
  const [childName,       setChildName]      = useState(params?.prefillName ?? '');
  const [gender,          setGender]         = useState<Gender | null>(null);
  const [birthMY,         setBirthMY]        = useState<BirthMonthYear | null>(null);

  // Age group is DERIVED from the required birth month+year (no separate pill):
  // one accurate source of age data, so age-gated features never fall back to
  // the skin-based age guess.
  const ageGroup = birthMY ? ageGroupFromMonthYear(birthMY.year, birthMY.month) : null;

  const canProceed =
    !!childName.trim() &&
    !!birthMY &&
    (!needsParentName || !!parentName.trim());

  const onNext = async () => {
    if (!birthMY || !ageGroup) return;

    // Save parent display_name to Supabase if we collected it
    if (needsParentName && parentName.trim() && user) {
      const trimmed = parentName.trim();
      const { error } = await supabase
        .from('profiles')
        .update({ display_name: trimmed } as never)
        .eq('user_id', user.id);

      if (error) {
        console.warn('[UStep1] Failed to save parent name:', error.message);
      } else {
        console.log('[UStep1] Parent display_name saved:', trimmed);
        // Refresh so greeting on dashboard uses the new name
        await refreshProfile(user.id);
      }
    }

    navigation.navigate('UStep2_Goal', {
      childName: childName.trim(),
      ageGroup,
      gender:    gender ?? undefined,
      birthDate: toBirthDateISO(birthMY.year, birthMY.month), // "YYYY-MM-01" (day is a placeholder)
      existingChildId,
    });
  };

  return (
    <OnboardingShell
      step={0} total={6} flowLabel={t('onboarding.flowLabel')}
      onNext={onNext}
      canProceed={canProceed}
      headerRight={<LanguagePicker />}
      nextTestID="onb1-next"
    >
      <Text style={[styles.heading, isRTL && styles.textRight]}>{t('onboarding.step1.title')}</Text>
      <Text style={[styles.sub, isRTL && styles.textRight]}>{t('onboarding.step1.sub')}</Text>

      {/* Parent name — only shown when display_name is missing or looks like an email */}
      {needsParentName && (
        <>
          <Text style={[styles.label, isRTL && styles.textRight]}>{t('onboarding.step1.parentNameLabel')}</Text>
          <TextInput
            testID="onb1-parent-name"
            style={[styles.input, isRTL && styles.textRight]}
            placeholder={t('onboarding.step1.parentNamePlaceholder')}
            placeholderTextColor={T.textMuted}
            value={parentName}
            onChangeText={setParentName}
            keyboardType="default"
            autoCapitalize="words"
            autoCorrect={false}
            spellCheck={false}
            returnKeyType="next"
            maxLength={40}
          />
        </>
      )}

      {/* Child name */}
      <Text style={[styles.label, isRTL && styles.textRight]}>{t('onboarding.step1.nameLabel')}</Text>
      <TextInput
        testID="onb1-child-name"
        style={[styles.input, isRTL && styles.textRight]}
        placeholder={t('onboarding.step1.namePlaceholder')}
        placeholderTextColor={T.textMuted}
        value={childName}
        onChangeText={setChildName}
        keyboardType="default"
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        returnKeyType="next"
        maxLength={40}
      />

      {/* Gender (optional) */}
      <Text style={[styles.label, isRTL && styles.textRight]}>{t('onboarding.step1.genderLabel')}</Text>
      <View style={[styles.pillRow, isRTL && styles.rowReverse]}>
        {GENDERS.map((g) => (
          <TouchableOpacity
            key={g.value}
            testID={`onb1-gender-${g.value}`}
            style={[styles.pill, gender === g.value && styles.pillActive]}
            onPress={() => setGender(gender === g.value ? null : g.value)}
            activeOpacity={0.8}
          >
            <Text style={[styles.pillText, gender === g.value && styles.pillTextActive]}>
              {t(g.labelKey)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Birth month + year (required). Month+year only — lowest friction that
          still gives an accurate age. Required so every onboarded child has
          reliable age data; age group is derived from it (see above), so there
          is no separate age pill and no skin-based age guess. Month+year also
          leaves room for a birthday-month personal touch later.
          Native: two compact selects; web: <input type="month">. */}
      <Text style={[styles.label, isRTL && styles.textRight]}>{t('onboarding.step1.birthMonthYearLabel')}</Text>
      <BirthMonthField
        testID="onb1-birth-month"
        value={birthMY}
        onChange={setBirthMY}
        monthLabel={t('onboarding.step1.birthMonthPlaceholder')}
        yearLabel={t('onboarding.step1.birthYearPlaceholder')}
        placeholder={t('onboarding.step1.birthMonthYearAria')}
        locale={i18n.language}
      />
      {!birthMY && (
        <Text
          testID="onb1-birthday-required"
          style={[styles.requiredHint, isRTL && styles.textRight]}
        >
          {t('onboarding.step1.birthMonthYearRequired')}
        </Text>
      )}

    </OnboardingShell>
  );
}

const styles = StyleSheet.create({
  heading: { color: T.text, fontSize: 24, fontWeight: '700', marginBottom: 6 },
  sub: { color: T.textMuted, fontSize: 15, marginBottom: 28, lineHeight: 22 },
  label: { color: T.text, fontSize: 13, fontWeight: '600', marginBottom: 10, marginTop: 4 },
  input: { backgroundColor: '#F9FAFB', color: T.text, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, marginBottom: 6, borderWidth: 1, borderColor: T.cardBorder, fontSize: 16 },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  pill: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 20, borderWidth: 1.5, borderColor: T.cardBorder, backgroundColor: T.card },
  pillActive: { backgroundColor: T.accent, borderColor: T.accent },
  pillText: { color: T.textMuted, fontWeight: '600', fontSize: 14 },
  pillTextActive: { color: '#fff' },
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  requiredHint: { color: T.textMuted, fontSize: 12, marginTop: 6, marginBottom: 2 },
});
