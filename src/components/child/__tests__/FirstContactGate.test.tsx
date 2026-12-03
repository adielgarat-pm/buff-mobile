/**
 * FirstContactGate — container gating for the first-contact moment (C1e).
 * Shows the moment only on a child surface that hasn't seen it and has at least
 * one visible incomplete task; marks seen exactly when it shows; fetches nothing
 * once seen / on a non-child surface.
 */
import { render, waitFor, fireEvent } from '@testing-library/react-native';
import FirstContactGate from '../FirstContactGate';
import {
  logStartChoiceShown,
  logStartChoiceMade,
} from '../../../lib/firstContactTelemetry';
import type { Task } from '../../../types/task';

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (k: string) => k }) }));

// Spy on the C3 events. rankVariant is reimplemented inline (a pure 3-branch map)
// rather than requireActual'd — the real module imports onboardingFunnel → the
// supabase client, which can't construct under jsdom/Node (WS). The real
// rankVariant is covered in firstContactTelemetry.test.ts.
jest.mock('../../../lib/firstContactTelemetry', () => ({
  logStartChoiceShown: jest.fn(),
  logStartChoiceMade: jest.fn(),
  rankVariant: (i: number) => (i <= 0 ? 'rank_0' : i === 1 ? 'rank_1' : 'rank_2'),
}));

const mockSeenState = { seen: false, loading: false, markSeen: jest.fn().mockResolvedValue(undefined) };
jest.mock('../../../hooks/useFirstContactSeen', () => ({
  useFirstContactSeen: (_childId: string | null) => mockSeenState,
}));

const mockChildDataState: { tasks: Task[]; loading: boolean } = { tasks: [], loading: false };
jest.mock('../../../hooks/useChildProgress', () => ({
  useChildData: (_childId: string | null) => mockChildDataState,
}));

jest.mock('../../../hooks/useAppSettings', () => ({
  useAppSettings: () => ({ settings: { friday_enabled: false } }),
}));

jest.mock('../../../contexts/ThemeContext', () => ({
  useChildTheme: () => ({
    card: '#fff',
    foreground: '#111',
    muted: '#eee',
    mutedForeground: '#666',
    accentText: '#09f',
  }),
}));

const task = (id: string, completed = false): Task => ({
  id,
  title: `Task ${id}`,
  time: '08:00',
  category: 'self-care',
  credits: 10,
  completed,
});

function renderGate(props: Partial<React.ComponentProps<typeof FirstContactGate>> = {}) {
  return render(
    <FirstContactGate
      childId="child-1"
      childName="Dana"
      band="junior"
      familyId="fam-1"
      source="view_as_child"
      {...props}
    />,
  );
}

describe('FirstContactGate', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSeenState.seen = false;
    mockSeenState.loading = false;
    mockSeenState.markSeen = jest.fn().mockResolvedValue(undefined);
    mockChildDataState.tasks = [task('a'), task('b')];
    mockChildDataState.loading = false;
  });

  it('shows the moment and marks seen when unseen with tasks', async () => {
    const { getByTestId } = renderGate();
    expect(getByTestId('first-contact-moment')).toBeTruthy();
    await waitFor(() => expect(mockSeenState.markSeen).toHaveBeenCalledTimes(1));
  });

  it('renders nothing (and does not mark) once already seen', () => {
    mockSeenState.seen = true;
    const { queryByTestId } = renderGate();
    expect(queryByTestId('first-contact-moment')).toBeNull();
    expect(mockSeenState.markSeen).not.toHaveBeenCalled();
  });

  it('renders nothing while the seen flag is still loading', () => {
    mockSeenState.loading = true;
    const { queryByTestId } = renderGate();
    expect(queryByTestId('first-contact-moment')).toBeNull();
    expect(mockSeenState.markSeen).not.toHaveBeenCalled();
  });

  it('renders nothing on a non-child surface (null childId)', () => {
    const { queryByTestId } = renderGate({ childId: null });
    expect(queryByTestId('first-contact-moment')).toBeNull();
  });

  it('waits (no moment, no mark) while tasks are still loading', () => {
    mockChildDataState.loading = true;
    const { queryByTestId } = renderGate();
    expect(queryByTestId('first-contact-moment')).toBeNull();
    expect(mockSeenState.markSeen).not.toHaveBeenCalled();
  });

  it('does not show or mark when there is no visible incomplete task (preserves the one-shot)', () => {
    mockChildDataState.tasks = [task('a', true), task('b', true)]; // all completed
    const { queryByTestId } = renderGate();
    expect(queryByTestId('first-contact-moment')).toBeNull();
    expect(mockSeenState.markSeen).not.toHaveBeenCalled();
  });
});

describe('FirstContactGate — C3 co-design telemetry', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSeenState.seen = false;
    mockSeenState.loading = false;
    mockSeenState.markSeen = jest.fn().mockResolvedValue(undefined);
    mockChildDataState.tasks = [task('a'), task('b')]; // same time → stable order a, b
    mockChildDataState.loading = false;
  });

  it('logs start_choice_shown once, carrying band + source, when the moment shows', async () => {
    renderGate();
    await waitFor(() => expect(logStartChoiceShown).toHaveBeenCalledTimes(1));
    expect(logStartChoiceShown).toHaveBeenCalledWith({
      familyId: 'fam-1', childId: 'child-1', band: 'junior', source: 'view_as_child',
    });
  });

  it('logs no start_choice_shown when the moment never shows (already seen)', () => {
    mockSeenState.seen = true;
    renderGate();
    expect(logStartChoiceShown).not.toHaveBeenCalled();
  });

  it('logs rank_0 when the pre-highlighted default is committed', () => {
    const { getByTestId } = renderGate();
    fireEvent.press(getByTestId('first-contact-mission-a')); // default is selected → second-less tap commits
    expect(logStartChoiceMade).toHaveBeenCalledWith({
      familyId: 'fam-1', childId: 'child-1', variant: 'rank_0',
    });
  });

  it('logs the swapped rank when the child picks another card then commits', () => {
    const { getByTestId } = renderGate();
    fireEvent.press(getByTestId('first-contact-mission-b')); // move highlight to rank 1
    fireEvent.press(getByTestId('first-contact-mission-b')); // commit
    expect(logStartChoiceMade).toHaveBeenCalledWith({
      familyId: 'fam-1', childId: 'child-1', variant: 'rank_1',
    });
  });

  it('logs variant "skipped" when the child dismisses with ×', () => {
    const { getByTestId } = renderGate();
    fireEvent.press(getByTestId('first-contact-skip'));
    expect(logStartChoiceMade).toHaveBeenCalledWith({
      familyId: 'fam-1', childId: 'child-1', variant: 'skipped',
    });
  });
});
