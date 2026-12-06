/**
 * ageGroup — birth month+year → age group derivation.
 *
 * The critical property (Adi, 2026-12): the 12-14 ↔ 15-18 edge (age 15) must be
 * correct with NO off-by-one. A child whose birthday has not yet happened this
 * year is still a year younger, and must land in the lower bucket. We also pin
 * the day=01 ISO convention used for the DATE column.
 */
import {
  ageFromMonthYear,
  ageGroupFromAge,
  ageGroupFromMonthYear,
  toBirthDateISO,
} from '../ageGroup';

// Fixed "today" so the tests are deterministic: 15 June 2026.
const NOW = new Date(2026, 5, 15); // month is 0-indexed → June

describe('ageFromMonthYear', () => {
  it('counts a birthday earlier in the year as already had', () => {
    // Born March 2015 → by June 2026 the March birthday has passed → 11.
    expect(ageFromMonthYear(2015, 3, NOW)).toBe(11);
  });

  it('subtracts a year when the birth month is still ahead this year', () => {
    // Born September 2015 → by June 2026 the Sept birthday has NOT happened → 10.
    expect(ageFromMonthYear(2015, 9, NOW)).toBe(10);
  });

  it('treats the birthday month itself (day=01 convention) as already had', () => {
    // Born June 2015, "today" is June 2026 → birthday reached → 11.
    expect(ageFromMonthYear(2015, 6, NOW)).toBe(11);
  });
});

describe('ageGroupFromMonthYear — 12-14 ↔ 15-18 boundary (age 15)', () => {
  it("a 14-year-old (birthday later this year) stays in 12-14", () => {
    // Born Sept 2011 → by June 2026 still 14 → 12-14 (NOT 15-18).
    expect(ageGroupFromMonthYear(2011, 9, NOW)).toBe('12-14');
  });

  it('a just-turned-15 child moves to 15-18', () => {
    // Born March 2011 → by June 2026 is 15 → 15-18.
    expect(ageGroupFromMonthYear(2011, 3, NOW)).toBe('15-18');
  });
});

describe('ageGroupFromAge buckets + clamping', () => {
  it.each([
    [4, '6-8'],   // below range → clamped up
    [6, '6-8'],
    [8, '6-8'],
    [9, '9-11'],
    [11, '9-11'],
    [12, '12-14'],
    [14, '12-14'],
    [15, '15-18'],
    [18, '15-18'],
    [25, '15-18'], // above range → clamped down
  ] as const)('age %i → %s', (age, group) => {
    expect(ageGroupFromAge(age)).toBe(group);
  });
});

describe('toBirthDateISO', () => {
  it('formats as YYYY-MM-01 with a zero-padded month (day is a placeholder)', () => {
    expect(toBirthDateISO(2016, 6)).toBe('2016-06-01');
    expect(toBirthDateISO(2016, 12)).toBe('2016-12-01');
  });
});
