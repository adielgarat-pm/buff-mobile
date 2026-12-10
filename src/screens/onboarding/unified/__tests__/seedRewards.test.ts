/**
 * buildSeedRewards — extracted from UStep5_Preview with NO behaviour change
 * (onboarding must stay exactly the same, Freemium v2 hard requirement).
 * The reference below is the pre-extraction inline algorithm, verbatim.
 */
import { buildSeedRewards } from '../seedRewards';
import { MOTIVATORS, REWARD_PICKS, FALLBACK_REWARDS, type AgeGroup, type RewardItem } from '../onboardingData';
import { ONBOARDING_CONFIG } from '../../../../config/onboardingConfig';
import { pickLang } from '../../../../lib/i18nString';

function referenceBuildRewards(motivatorsIn: string[] | undefined, ageGroup: AgeGroup): RewardItem[] {
  const motivators = motivatorsIn ?? [];
  const combined = motivators.flatMap(motivatorId =>
    (REWARD_PICKS[motivatorId] as Record<AgeGroup, typeof FALLBACK_REWARDS> | undefined)?.[ageGroup] ?? []
  );
  const seen = new Set<string>();
  const deduped = combined.filter(r => {
    const key = pickLang(r.title, 'en');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return deduped.length > 0 ? deduped : FALLBACK_REWARDS.slice(0, ONBOARDING_CONFIG.DEFAULT_REWARDS_COUNT);
}

const AGES: AgeGroup[] = ['6-8', '9-11', '12-14', '15-18'];
const IDS = MOTIVATORS.map(m => m.id);

describe('buildSeedRewards — parity with the onboarding inline builder', () => {
  test('identical for every age group × every single / pair / all motivators, and none', () => {
    const combos: (string[] | undefined)[] = [undefined, [], IDS];
    for (const a of IDS) {
      combos.push([a]);
      for (const b of IDS) if (a !== b) combos.push([a, b]);
    }
    for (const age of AGES) {
      for (const m of combos) {
        expect(buildSeedRewards(m, age)).toEqual(referenceBuildRewards(m, age));
      }
    }
  });

  test('fallback:false returns [] instead of the generic fallback (for Edit focus)', () => {
    expect(buildSeedRewards([], '9-11', { fallback: false })).toEqual([]);
    expect(buildSeedRewards(['money'], '9-11', { fallback: false })).toEqual([]);
  });
});

// pkg/teen-rewards — teens (12-18) get access-based rewards the parent controls
// (friends/space/rides/autonomy), never the young "pajama party" default.
describe('teen rewards (pkg/teen-rewards)', () => {
  const en = (rs: RewardItem[]) => rs.map(r => pickLang(r.title, 'en'));
  const TEEN: AgeGroup[] = ['12-14', '15-18'];

  test('social → friends-night + curfew, never pajama party', () => {
    for (const age of TEEN) {
      const titles = en(buildSeedRewards(['social'], age));
      expect(titles).toEqual([
        "A night with friends — your pick, the living room's yours",
        'Extended curfew by 30 minutes',
      ]);
      expect(titles.some(t => t.includes('Pajama party'))).toBe(false);
      expect(titles.some(t => t.includes('Family movie night'))).toBe(false);
    }
  });

  test('privileges → ride + living room + favorite activity', () => {
    for (const age of TEEN) {
      const titles = en(buildSeedRewards(['privileges'], age));
      expect(titles).toEqual([
        'A special ride — you pick where (friends, a club, a hangout)',
        "The living room's yours for the evening — a movie, gaming, or friends",
        'Your favorite activity or hobby — your pick',
      ]);
    }
  });

  test('money is never auto-seeded at any age (parent-confirmed suggestion only)', () => {
    for (const age of AGES) {
      expect(buildSeedRewards(['money'], age, { fallback: false })).toEqual([]);
    }
  });

  test('younger bands are untouched — pajama party stays a 9-11 social reward', () => {
    expect(en(buildSeedRewards(['social'], '9-11'))).toContain('Pajama party — 2 friends + movie');
  });
});
