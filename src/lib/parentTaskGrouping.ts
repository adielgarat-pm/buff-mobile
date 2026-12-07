/**
 * Parent Tasks — fold repeated one-time (dated) tasks into a single display row.
 *
 * The scheduler stores a one-time task as one row PER date (`dueDate`), so a
 * study plan like "math practice every day until the exam" becomes 13 separate
 * rows that look identical in the parent list (title + time only). This helper
 * groups those rows into ONE display row per identity and summarises their dates
 * as compact ranges ("6–12/12, 16–21/12").
 *
 * Display-only: the underlying rows are untouched — the child engine still reads
 * one row per date. Recurring tasks (`scheduleDays`, no `dueDate`) and single
 * one-time tasks each stay their own row, exactly as before.
 *
 * See docs/sessions/* (parent task consolidation) and INTEGRATION_LEARNINGS
 * FLAG: multi-date task model (the real fix, scoped to the teens package).
 */
import type { Task } from '../types/task';

export interface ParentTaskRow {
  /** Stable key for React lists. */
  key: string;
  /** Representative task — drives title/time/credits/category/status/copy. */
  rep: Task;
  /** Every task folded into this row (dated ones sorted ascending by dueDate). */
  occurrences: Task[];
  /** Sorted unique ISO 'YYYY-MM-DD' dates (empty when the rep has no dueDate). */
  dueDates: string[];
  /** True only when more than one dated occurrence folds into this row. */
  isSeries: boolean;
}

// Two dated tasks fold together when these all match. Credits/category are part
// of the identity so "same title, different reward" is NOT silently merged.
const seriesKey = (t: Task): string =>
  [t.title, t.time, t.credits, t.category].join('\u0000');

/** Days since the Unix epoch for a 'YYYY-MM-DD' string — calendar, TZ-independent. */
function toDayNumber(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

/**
 * Collapse a task list (already filtered to a phase/section) into display rows,
 * preserving first-appearance order so the list stays stable across refetches.
 */
export function buildParentTaskRows(tasks: Task[]): ParentTaskRow[] {
  const groups = new Map<string, Task[]>();
  const order: string[] = [];

  for (const task of tasks) {
    // Only one-time (dated) tasks fold; everything else gets a per-id key so it
    // remains its own single row.
    const key = task.dueDate ? `S:${seriesKey(task)}` : `U:${task.id}`;
    const bucket = groups.get(key);
    if (bucket) {
      bucket.push(task);
    } else {
      groups.set(key, [task]);
      order.push(key);
    }
  }

  return order.map((key) => {
    const occ = groups.get(key)!;
    const dated = occ.every((o) => !!o.dueDate);
    const occurrences = dated
      ? [...occ].sort((a, b) =>
          a.dueDate! < b.dueDate! ? -1 : a.dueDate! > b.dueDate! ? 1 : 0,
        )
      : occ;
    const dueDates = dated
      ? Array.from(new Set(occurrences.map((o) => o.dueDate!))).sort()
      : [];
    return {
      key,
      rep: occurrences[0],
      occurrences,
      dueDates,
      isSeries: dated && occurrences.length > 1,
    };
  });
}

/**
 * Compact a set of ISO dates into human ranges: consecutive calendar days become
 * "d1–d2/m"; a gap starts a new run; runs join with ", ".
 *   ['2026-12-06'..'2026-12-12','2026-12-16'..'2026-12-21'] → "6–12/12, 16–21/12"
 * A run that spans a month boundary renders both months ("30/11–2/12").
 */
export function formatDueDateRanges(isoDates: string[]): string {
  const uniq = Array.from(new Set(isoDates.filter(Boolean))).sort();
  if (uniq.length === 0) return '';

  const runs: Array<[string, string]> = [];
  let start = uniq[0];
  let prev = uniq[0];
  for (let i = 1; i < uniq.length; i++) {
    if (toDayNumber(uniq[i]) === toDayNumber(prev) + 1) {
      prev = uniq[i];
    } else {
      runs.push([start, prev]);
      start = prev = uniq[i];
    }
  }
  runs.push([start, prev]);

  const dm = (iso: string) => {
    const [, m, d] = iso.split('-').map(Number);
    return { m, d };
  };

  return runs
    .map(([s, e]) => {
      const a = dm(s);
      const b = dm(e);
      if (s === e) return `${a.d}/${a.m}`;
      if (a.m === b.m) return `${a.d}–${b.d}/${b.m}`;
      return `${a.d}/${a.m}–${b.d}/${b.m}`;
    })
    .join(', ');
}
