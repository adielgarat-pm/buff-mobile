import { buildParentTaskRows, formatDueDateRanges } from '../parentTaskGrouping';
import type { Task } from '../../types/task';

const task = (over: Partial<Task>): Task => ({
  id: Math.random().toString(36).slice(2),
  title: 'תרגול מתמטיקה – שעה',
  time: '16:00',
  category: 'learning',
  credits: 25,
  completed: false,
  ...over,
});

describe('formatDueDateRanges', () => {
  it('returns empty for no dates', () => {
    expect(formatDueDateRanges([])).toBe('');
  });

  it('renders a single date as d/m', () => {
    expect(formatDueDateRanges(['2026-12-07'])).toBe('7/12');
  });

  it('collapses consecutive days into one range', () => {
    expect(formatDueDateRanges(['2026-12-06', '2026-12-07', '2026-12-08'])).toBe('6–8/12');
  });

  it('splits non-consecutive days into separate runs (Itay math plan)', () => {
    const dates = [
      '2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10',
      '2026-12-11', '2026-12-12', '2026-12-16', '2026-12-17', '2026-12-18',
      '2026-12-19', '2026-12-20', '2026-12-21',
    ];
    expect(formatDueDateRanges(dates)).toBe('6–12/12, 16–21/12');
  });

  it('dedupes and sorts unsorted input', () => {
    expect(formatDueDateRanges(['2026-12-08', '2026-12-06', '2026-12-08', '2026-12-07']))
      .toBe('6–8/12');
  });

  it('spans a month boundary with both months', () => {
    expect(formatDueDateRanges(['2026-11-30', '2026-12-01', '2026-12-02']))
      .toBe('30/11–2/12');
  });
});

describe('buildParentTaskRows', () => {
  it('folds dated tasks of the same identity into one series row', () => {
    const tasks = [
      task({ id: 'a', dueDate: '2026-12-07' }),
      task({ id: 'b', dueDate: '2026-12-06' }),
      task({ id: 'c', dueDate: '2026-12-08' }),
    ];
    const rows = buildParentTaskRows(tasks);
    expect(rows).toHaveLength(1);
    expect(rows[0].isSeries).toBe(true);
    expect(rows[0].occurrences).toHaveLength(3);
    // occurrences sorted ascending by dueDate; rep is the earliest
    expect(rows[0].rep.id).toBe('b');
    expect(rows[0].dueDates).toEqual(['2026-12-06', '2026-12-07', '2026-12-08']);
  });

  it('does NOT merge same title with different credits or time', () => {
    const tasks = [
      task({ id: 'a', dueDate: '2026-12-07', credits: 25 }),
      task({ id: 'b', dueDate: '2026-12-07', credits: 5 }),
      task({ id: 'c', dueDate: '2026-12-07', time: '19:00' }),
    ];
    const rows = buildParentTaskRows(tasks);
    expect(rows).toHaveLength(3);
    expect(rows.every((r) => !r.isSeries)).toBe(true);
  });

  it('keeps a single dated task as a non-series row carrying its date', () => {
    const rows = buildParentTaskRows([task({ id: 'x', title: 'מבחן במתמטיקה', dueDate: '2026-12-21' })]);
    expect(rows).toHaveLength(1);
    expect(rows[0].isSeries).toBe(false);
    expect(rows[0].dueDates).toEqual(['2026-12-21']);
  });

  it('never folds recurring/undated tasks — each stays its own row', () => {
    const tasks = [
      task({ id: 'r1', dueDate: undefined, scheduleDays: [0, 1, 2] }),
      task({ id: 'r2', dueDate: undefined, scheduleDays: [0, 1, 2] }),
    ];
    const rows = buildParentTaskRows(tasks);
    expect(rows).toHaveLength(2);
    expect(rows.every((r) => !r.isSeries && r.dueDates.length === 0)).toBe(true);
  });

  it('preserves first-appearance order of groups', () => {
    const tasks = [
      task({ id: 'm1', title: 'מתמטיקה', dueDate: '2026-12-06' }),
      task({ id: 'p1', title: 'פיזיקה', time: '17:00', dueDate: '2026-12-06' }),
      task({ id: 'm2', title: 'מתמטיקה', dueDate: '2026-12-07' }),
    ];
    const rows = buildParentTaskRows(tasks);
    expect(rows.map((r) => r.rep.title)).toEqual(['מתמטיקה', 'פיזיקה']);
    expect(rows[0].occurrences).toHaveLength(2);
  });
});
