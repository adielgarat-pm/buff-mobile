/**
 * BirthMonthField (native — Android + iOS).
 *
 * Onboarding collects only the child's birth MONTH + YEAR (lowest friction that
 * still gives an accurate age — the exact day is not needed and asking for it
 * adds a step). The platform `DateTimePicker` is a full day/month/year control,
 * so instead we render two compact "selects": a Month field and a Year field,
 * each opening a scrollable modal list. No extra dependency — built from RN core.
 * The web counterpart (BirthMonthField.web.tsx) renders `<input type="month">`;
 * Metro resolves each automatically per platform.
 *
 * Contract: the value is a { year, month } pair (month is 1-12), emitted only
 * once BOTH month and year are chosen — so a half-filled picker never passes the
 * required check in UStep1. Downstream the pair becomes `YYYY-MM-01` (see
 * lib/ageGroup toBirthDateISO); the day is a placeholder because we never
 * collect it. A future month in the current year is not offered (max = today).
 */
import { useState } from 'react';
import { Text, View, TouchableOpacity, Modal, ScrollView, StyleSheet } from 'react-native';
import { PARENT_THEME as T } from '../theme';

export type BirthMonthYear = { year: number; month: number };

type Props = {
  value: BirthMonthYear | null;
  onChange: (v: BirthMonthYear) => void;
  /** Label for the month select when empty, e.g. "Month". */
  monthLabel: string;
  /** Label for the year select when empty, e.g. "Year". */
  yearLabel: string;
  /** Shared-contract props; unused on native (the selects carry their own labels). */
  placeholder?: string;
  /** App language, used to localise month names. */
  locale: string;
  /** E2E hook on the wrapper (the two selects also carry their own testIDs). */
  testID?: string;
};

const NOW = new Date();
const CURRENT_YEAR = NOW.getFullYear();
const CURRENT_MONTH = NOW.getMonth() + 1; // 1-indexed

// Years spanning ages ~4..30 — generous around the 6-18 target so the picker
// never blocks a valid child, newest first.
const YEARS: number[] = Array.from({ length: 27 }, (_, i) => CURRENT_YEAR - 4 - i);

function monthName(m: number, locale: string): string {
  return new Date(2020, m - 1, 1).toLocaleDateString(locale, { month: 'long' });
}

export default function BirthMonthField({ value, onChange, monthLabel, yearLabel, locale, testID }: Props) {
  const [picker, setPicker] = useState<null | 'month' | 'year'>(null);
  const [month, setMonth]   = useState<number | null>(value?.month ?? null);
  const [year, setYear]     = useState<number | null>(value?.year ?? null);

  const emit = (m: number | null, y: number | null) => {
    if (m != null && y != null) onChange({ year: y, month: m });
  };

  const chooseMonth = (m: number) => {
    setMonth(m);
    emit(m, year);
    setPicker(null);
  };

  const chooseYear = (y: number) => {
    // If this year is the current year, a future month would make a future date
    // — pull the month back to the current month in that case.
    let m = month;
    if (y === CURRENT_YEAR && m != null && m > CURRENT_MONTH) {
      m = CURRENT_MONTH;
      setMonth(m);
    }
    setYear(y);
    emit(m, y);
    setPicker(null);
  };

  // Month options depend on the chosen year: no future months in the current year.
  const monthOptions =
    year === CURRENT_YEAR
      ? Array.from({ length: CURRENT_MONTH }, (_, i) => i + 1)
      : Array.from({ length: 12 }, (_, i) => i + 1);

  const monthText = month != null ? monthName(month, locale) : monthLabel;
  const yearText  = year != null ? String(year) : yearLabel;

  return (
    <View testID={testID}>
      <View style={styles.row}>
        <TouchableOpacity
          testID="birth-month-select"
          style={[styles.select, month != null && styles.selectFilled]}
          onPress={() => setPicker('month')}
          activeOpacity={0.8}
        >
          <Text style={[styles.selectText, month != null && styles.selectTextFilled]} numberOfLines={1}>
            {monthText}
          </Text>
          <Text style={styles.caret}>▾</Text>
        </TouchableOpacity>

        <TouchableOpacity
          testID="birth-year-select"
          style={[styles.select, year != null && styles.selectFilled]}
          onPress={() => setPicker('year')}
          activeOpacity={0.8}
        >
          <Text style={[styles.selectText, year != null && styles.selectTextFilled]} numberOfLines={1}>
            {yearText}
          </Text>
          <Text style={styles.caret}>▾</Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={picker !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPicker(null)}
      >
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={() => setPicker(null)}>
          <View style={styles.sheet}>
            <ScrollView>
              {picker === 'month' &&
                monthOptions.map((m) => (
                  <TouchableOpacity
                    key={m}
                    testID={`birth-month-opt-${m}`}
                    style={[styles.opt, month === m && styles.optActive]}
                    onPress={() => chooseMonth(m)}
                  >
                    <Text style={[styles.optText, month === m && styles.optTextActive]}>
                      {monthName(m, locale)}
                    </Text>
                  </TouchableOpacity>
                ))}
              {picker === 'year' &&
                YEARS.map((y) => (
                  <TouchableOpacity
                    key={y}
                    testID={`birth-year-opt-${y}`}
                    style={[styles.opt, year === y && styles.optActive]}
                    onPress={() => chooseYear(y)}
                  >
                    <Text style={[styles.optText, year === y && styles.optTextActive]}>{y}</Text>
                  </TouchableOpacity>
                ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10, marginBottom: 4 },
  select: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: T.cardBorder,
  },
  selectFilled: { borderColor: T.accent, backgroundColor: '#F5F3FF' },
  selectText: { flex: 1, color: T.textMuted, fontSize: 15 },
  selectTextFilled: { color: T.text, fontWeight: '500' },
  caret: { color: T.textMuted, fontSize: 14, marginLeft: 8 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', padding: 32 },
  sheet: { backgroundColor: T.card, borderRadius: 16, maxHeight: '70%', overflow: 'hidden' },
  opt: { paddingVertical: 14, paddingHorizontal: 20, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: T.cardBorder },
  optActive: { backgroundColor: '#F5F3FF' },
  optText: { color: T.text, fontSize: 16, textAlign: 'center' },
  optTextActive: { color: T.accent, fontWeight: '700' },
});
