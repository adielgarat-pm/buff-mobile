/**
 * pickFirstMission / rankMissionsByProximity — order onboarding tasks by how
 * near their time-of-day is to "now".
 *
 * `pickFirstMission` (pkg/first-win P1c) chose the single "first mission":
 * onboarding seeds tasks in buckets 08:00 / 12:00 / 16:00 / 20:00
 * (starterTasks/timeOfDay.ts). The old rule took the earliest task by `time`, so
 * a parent signing up in the evening handed the child "morning routine". The
 * rule here picks the task whose time is nearest to now.
 *
 * `rankMissionsByProximity` (pkg/child-first-contact C1) returns the SAME order
 * as a full list: the child's first-contact "start choice" shows rank[0] as the
 * pre-selected default and rank[1..] as the "or this one" swap options.
 * `pickFirstMission` now delegates to it, so `rankMissionsByProximity(...)[0]`
 * always equals `pickFirstMission(...)` — one source of truth for the tie-break,
 * no drift from the onboarding first-mission pick.
 *
 * Pure and deterministic: `nowMinutes` is injected. A task with no/blank/bad
 * `time` sorts last (it can't be "near now"); ties keep the earlier clock time,
 * and full ties keep input order, so the result is stable and order-independent.
 */
export interface MissionTask {
  id: string;
  title: string;
  time?: string | null;
}

/** Minutes-since-midnight for an "HH:MM" string, or null if unparseable. */
function toMinutes(time: string | null | undefined): number | null {
  if (!time) return null;
  const m = /^(\d{1,2}):(\d{2})/.exec(time.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

/**
 * All tasks ordered by distance-to-now (ascending). Timeless/blank/bad-time
 * tasks go last; ties break on the earlier clock time; full ties keep input
 * order (stable). Returns a new array — the input is never mutated.
 */
export function rankMissionsByProximity<T extends MissionTask>(
  tasks: readonly T[],
  nowMinutes: number,
): T[] {
  return tasks
    .map((task, index) => {
      const mins = toMinutes(task.time);
      // Distance to now; timeless tasks go last (Infinity). `clock` tie-breaks
      // on the earlier clock time; `index` keeps full ties in input order.
      const distance = mins == null ? Infinity : Math.abs(mins - nowMinutes);
      const clock = mins == null ? Infinity : mins;
      return { task, index, distance, clock };
    })
    .sort(
      (a, b) =>
        // Infinity - Infinity is NaN (falsy) → falls through to clock, then
        // index, so two timeless tasks stay in input order rather than NaN-sort.
        a.distance - b.distance || a.clock - b.clock || a.index - b.index,
    )
    .map((decorated) => decorated.task);
}

export function pickFirstMission<T extends MissionTask>(
  tasks: readonly T[],
  nowMinutes: number,
): T | null {
  return rankMissionsByProximity(tasks, nowMinutes)[0] ?? null;
}
