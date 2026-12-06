/**
 * BirthMonthField (web).
 *
 * Onboarding collects only the child's birth MONTH + YEAR (lowest friction that
 * still gives an accurate age — the exact day is not needed and asking for it
 * adds a step). On web this is a native `<input type="month">`, which
 * react-native-web passes straight through to react-dom and which renders the
 * platform's own month/year UI.
 *
 * Contract matches BirthMonthField.tsx (native): the value is a
 * { year, month } pair (month is 1-12), emitted only once a full month+year is
 * chosen. Downstream the pair becomes `YYYY-MM-01` (see lib/ageGroup
 * toBirthDateISO); the day is a placeholder because we never collect it.
 */
import { PARENT_THEME as T } from '../theme';

export type BirthMonthYear = { year: number; month: number };

type Props = {
  value: BirthMonthYear | null;
  onChange: (v: BirthMonthYear) => void;
  /** Accessible label (browsers render their own month/year UI). */
  placeholder: string;
  /** Native-only labels; part of the shared contract, unused on web. */
  monthLabel?: string;
  yearLabel?: string;
  /** Part of the shared contract; unused on web. */
  locale?: string;
  /** E2E hook — rendered as data-testid on the <input>. */
  testID?: string;
};

/** { year, month } → "YYYY-MM" for the input's value attribute. */
function toInputValue(v: BirthMonthYear | null): string {
  return v ? `${v.year}-${String(v.month).padStart(2, '0')}` : '';
}

export default function BirthMonthField({ value, onChange, placeholder, testID }: Props) {
  const now = new Date();
  const max = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  return (
    <input
      type="month"
      data-testid={testID}
      value={toInputValue(value)}
      max={max}
      aria-label={placeholder}
      onChange={(e) => {
        const v = e.target.value; // "YYYY-MM"
        if (v) {
          const [y, m] = v.split('-').map(Number);
          if (y && m) onChange({ year: y, month: m });
        }
      }}
      style={{
        width: '100%',
        boxSizing: 'border-box',
        backgroundColor: '#F9FAFB',
        color: T.text,
        borderRadius: 12,
        padding: '14px 16px',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: value ? T.accent : T.cardBorder,
        fontSize: 16,
        fontFamily: 'inherit',
        marginBottom: 4,
      }}
    />
  );
}
