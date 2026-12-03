import { pickFirstMission, rankMissionsByProximity } from '../pickFirstMission';

const T = (id: string, time: string | null) => ({ id, title: id, time });
const morning = T('morning', '08:00');
const school = T('school', '12:00');
const afternoon = T('afternoon', '16:00');
const evening = T('evening', '20:00');
const all = [morning, school, afternoon, evening];

describe('pickFirstMission', () => {
  it('returns null for an empty list', () => {
    expect(pickFirstMission([], 8 * 60)).toBeNull();
  });

  it('picks the morning task at 07:30', () => {
    expect(pickFirstMission(all, 7 * 60 + 30)?.id).toBe('morning');
  });

  it('picks the evening task at 21:00 (the bug case: not "morning routine")', () => {
    expect(pickFirstMission(all, 21 * 60)?.id).toBe('evening');
  });

  it('picks the nearest around midday', () => {
    expect(pickFirstMission(all, 13 * 60)?.id).toBe('school');
    expect(pickFirstMission(all, 15 * 60)?.id).toBe('afternoon');
  });

  it('is order-independent (ties keep the earlier clock time)', () => {
    // 10:00 is equidistant from 08:00 and 12:00 → earlier (08:00) wins, either order.
    expect(pickFirstMission([morning, school], 10 * 60)?.id).toBe('morning');
    expect(pickFirstMission([school, morning], 10 * 60)?.id).toBe('morning');
  });

  it('sorts timeless/blank/bad times last but still returns one when only those exist', () => {
    expect(pickFirstMission([evening, T('notime', null)], 20 * 60)?.id).toBe('evening');
    expect(pickFirstMission([T('bad', '99:99'), T('blank', '')], 12 * 60)?.id).toBe('bad');
  });
});

describe('rankMissionsByProximity (C1 start choice)', () => {
  it('returns [] for an empty list', () => {
    expect(rankMissionsByProximity([], 8 * 60)).toEqual([]);
  });

  it('orders all tasks by distance-to-now (default first, then swap options)', () => {
    // 15:00 → afternoon(16:00) nearest, then school(12:00), then evening(20:00), then morning(08:00).
    expect(rankMissionsByProximity(all, 15 * 60).map((t) => t.id)).toEqual([
      'afternoon',
      'school',
      'evening',
      'morning',
    ]);
  });

  it('rank[0] always equals pickFirstMission (no UStep6 drift)', () => {
    [0, 7 * 60 + 30, 10 * 60, 13 * 60, 15 * 60, 21 * 60, 23 * 60 + 59].forEach((now) => {
      expect(rankMissionsByProximity(all, now)[0]?.id).toBe(pickFirstMission(all, now)?.id);
    });
  });

  it('does not mutate the input array', () => {
    const input = [evening, morning, school];
    const before = input.map((t) => t.id);
    rankMissionsByProximity(input, 15 * 60);
    expect(input.map((t) => t.id)).toEqual(before);
  });

  it('is order-independent and keeps earlier clock time on a tie', () => {
    // 10:00 equidistant from 08:00 and 12:00 → earlier (08:00) leads, either input order.
    expect(rankMissionsByProximity([morning, school], 10 * 60).map((t) => t.id)).toEqual([
      'morning',
      'school',
    ]);
    expect(rankMissionsByProximity([school, morning], 10 * 60).map((t) => t.id)).toEqual([
      'morning',
      'school',
    ]);
  });

  // Degrade matrix (SPEC §0.5 / TESTS C1 Hat-1)
  describe('degrade matrix', () => {
    it('0 tasks → empty (moment shows no choice, still completes/skips)', () => {
      expect(rankMissionsByProximity([], 12 * 60)).toEqual([]);
    });

    it('1 task → single element, it is the default (no swap options)', () => {
      const ranked = rankMissionsByProximity([morning], 20 * 60);
      expect(ranked.map((t) => t.id)).toEqual(['morning']);
      expect(ranked.slice(1)).toEqual([]); // no "or this one" affordance
    });

    it('1 timed + rest untimed → the timed task is the default', () => {
      const ranked = rankMissionsByProximity(
        [T('untimed-a', null), school, T('untimed-b', '')],
        18 * 60,
      );
      expect(ranked[0].id).toBe('school');
      expect(ranked.map((t) => t.id).slice(0, 1)).toEqual(['school']);
    });

    it('all untimed → stable input order, no crash, every task kept', () => {
      const input = [T('a', null), T('b', ''), T('c', '99:99')];
      const ranked = rankMissionsByProximity(input, 12 * 60);
      expect(ranked.map((t) => t.id)).toEqual(['a', 'b', 'c']);
    });
  });
});
