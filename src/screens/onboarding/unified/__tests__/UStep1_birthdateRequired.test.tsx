/**
 * UStep1_birthdateRequired — guards the hard requirement that a child's birth
 * month + year must be entered before onboarding can advance past the profile
 * step, and that the age group is DERIVED from it (no separate age pill).
 *
 * Birth date was optional, which left ~56% of child profiles with no age data
 * and forced age-gated features onto a skin-based age guess (Adi decision,
 * 2026-12). This test fails if someone drops `birthMY` from `canProceed` or
 * stops threading the derived age group / birth date forward.
 *
 * BirthMonthField is mocked to a single pressable so we exercise UStep1's
 * required-field gating + derivation, not the platform selects (those live in
 * BirthMonthField). Fully offline — navigation/auth/i18n are mocked.
 */
import { render, fireEvent } from '@testing-library/react-native';
import UStep1_ChildProfile from '../UStep1_ChildProfile';
import { ageGroupFromMonthYear } from '../../../../lib/ageGroup';

const mockNavigate = jest.fn();

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string) => k, i18n: { language: 'en' } }),
}));

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate, goBack: jest.fn() }),
  useRoute:      () => ({ params: {} }),
}));

jest.mock('../../../../contexts/LanguageContext', () => ({
  useRTLStyles: () => ({ isRTL: false }),
}));

jest.mock('../../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user:           { id: 'parent-1' },
    profile:        { display_name: 'Parent' }, // non-email → parent name not asked
    refreshProfile: jest.fn(),
    familyId:       'fam-1',
  }),
}));

jest.mock('../../../../hooks/useStepReachedLog', () => ({
  useStepReachedLog: jest.fn(),
}));

jest.mock('../../../../integrations/supabase/client', () => ({
  supabase: { from: jest.fn() },
}));

jest.mock('../../../../components/LanguagePicker', () => () => null);

// Mock the platform-split BirthMonthField: a button that emits a full month+year.
jest.mock('../../../../components/BirthMonthField', () => {
  const { Text, TouchableOpacity } = require('react-native');
  return {
    __esModule: true,
    default: function MockBirthMonthField({ value, onChange }: any) {
      return (
        <TouchableOpacity
          testID="mock-birth-my"
          onPress={() => onChange({ year: 2016, month: 6 })}
        >
          <Text>{value ? `${value.year}-${value.month}` : 'pick'}</Text>
        </TouchableOpacity>
      );
    },
  };
});

const fillName = (api: ReturnType<typeof render>) =>
  fireEvent.changeText(api.getByTestId('onb1-child-name'), 'Gal');

beforeEach(() => jest.clearAllMocks());

describe('UStep1 — birth month+year is required', () => {
  it('keeps Next disabled and shows the required hint before a birth month+year is chosen', () => {
    const api = render(<UStep1_ChildProfile />);
    fillName(api);

    expect(api.getByTestId('onb1-next').props.accessibilityState?.disabled).toBe(true);
    expect(api.queryByTestId('onb1-birthday-required')).not.toBeNull();

    fireEvent.press(api.getByTestId('onb1-next'));
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('has no standalone age pill (age is derived from birth month+year)', () => {
    const api = render(<UStep1_ChildProfile />);
    expect(api.queryByTestId('onb1-age-9-11')).toBeNull();
    expect(api.queryByTestId('onb1-age-15-18')).toBeNull();
  });

  it('enables Next and navigates with derived age group + YYYY-MM-01 birth date', () => {
    const api = render(<UStep1_ChildProfile />);
    fillName(api);
    fireEvent.press(api.getByTestId('mock-birth-my')); // emits { year: 2016, month: 6 }

    expect(api.queryByTestId('onb1-birthday-required')).toBeNull();
    expect(api.getByTestId('onb1-next').props.accessibilityState?.disabled).toBe(false);

    fireEvent.press(api.getByTestId('onb1-next'));
    expect(mockNavigate).toHaveBeenCalledTimes(1);
    const [screen, params] = mockNavigate.mock.calls[0];
    expect(screen).toBe('UStep2_Goal');
    expect(params.childName).toBe('Gal');
    expect(params.birthDate).toBe('2016-06-01');
    expect(params.ageGroup).toBe(ageGroupFromMonthYear(2016, 6));
  });
});
