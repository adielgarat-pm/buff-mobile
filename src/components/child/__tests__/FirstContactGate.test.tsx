/**
 * FirstContactGate — container gating for the first-contact moment (C1e).
 * Shows the moment only on a child surface that hasn't seen it and has at least
 * one visible incomplete task; marks seen exactly when it shows; fetches nothing
 * once seen / on a non-child surface.
 */
import { render, waitFor } from '@testing-library/react-native';
import FirstContactGate from '../FirstContactGate';
import type { Task } from '../../../types/task';

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (k: string) => k }) }));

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
    <FirstContactGate childId="child-1" childName="Dana" band="junior" {...props} />,
  );
}

describe('FirstContactGate', () => {
  beforeEach(() => {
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
