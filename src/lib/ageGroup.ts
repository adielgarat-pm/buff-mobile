/**
 * Age-group derivation from a birth month + year.
 *
 * Onboarding collects only MONTH + YEAR (lowest friction that still yields an
 * accurate age — see BirthMonthField) and stores it in profiles.birth_date (a
 * DATE column) with the day fixed to 01 as an "unknown day" placeholder. Age is
 * therefore computed at month precision: the birthday is treated as occurring
 * from the 1st of the birth month.
 *
 * We subtract a year while the birth month is still ahead of us in the current
 * year, so a child who has NOT yet had this year's birthday lands in the right
 * bucket — this is what keeps the 12-14 ↔ 15-18 edge (age 15) correct with no
 * off-by-one. The returned groups match onboardingData.AgeGroup and the age
 * model used by isTeenAgeGroup / experienceBand.
 */
import type { AgeGroup } from '../screens/onboarding/unified/onboardingData';

/** Current age given a birth month (1-12) + year, at month precision. */
export function ageFromMonthYear(year: number, month: number, now: Date = new Date()): number {
  const curYear  = now.getFullYear();
  const curMonth = now.getMonth() + 1; // 1-indexed to match the 1-12 `month` arg
  let age = curYear - year;
  // Birthday (1st of the birth month) hasn't arrived yet this year → not that old yet.
  if (curMonth < month) age -= 1;
  return age;
}

/** Map a whole-year age onto a BUFF age group, clamped to the 6-18 range. */
export function ageGroupFromAge(age: number): AgeGroup {
  if (age <= 8)  return '6-8';
  if (age <= 11) return '9-11';
  if (age <= 14) return '12-14';
  return '15-18';
}

/** Convenience: birth month + year → age group. */
export function ageGroupFromMonthYear(year: number, month: number, now: Date = new Date()): AgeGroup {
  return ageGroupFromAge(ageFromMonthYear(year, month, now));
}

/** birth month + year → "YYYY-MM-01" for the DATE column (day is a placeholder). */
export function toBirthDateISO(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}-01`;
}
