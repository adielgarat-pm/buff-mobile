/**
 * Regression (e2e 2026-12-04): tapping a day1_routine_reminder row in the bell
 * feed used navigate(), which left the feed modal as the only route once the
 * preview swapped ParentApp→ChildApp (stuck screen, GO_BACK unhandled). It must
 * RESET the root, exactly like the tray bridge.
 */
import { render, fireEvent } from '@testing-library/react-native';

const mockNav = { goBack: jest.fn(), navigate: jest.fn(), reset: jest.fn() };
const mockMarkRead = jest.fn();
let mockItems: Record<string, unknown>[] = [];

jest.mock('@react-navigation/native', () => ({ useNavigation: () => mockNav }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (k: string) => k }) }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('../../../hooks/useNotificationsFeed', () => ({
  useNotificationsFeed: () => ({ items: mockItems, loading: false, markRead: mockMarkRead, markAllRead: jest.fn() }),
}));
jest.mock('../../../lib/notificationClass', () => ({ isVisibleInFeed: () => true }));
jest.mock('../../../lib/notificationTimeBuckets', () => ({
  bucketize: (items: unknown[]) => [{ bucket: 'today', items }],
}));
// The core's dispatch side pulls in navigationRef + the supabase client; only
// the pure mapper (real, unmocked) is exercised here.
jest.mock('../../../navigation/navigationRef', () => ({ navigationRef: {}, currentRootRouteName: () => null }));
jest.mock('../../../lib/onboardingFunnel', () => ({ logOnboardingEvent: jest.fn() }));
jest.mock('../../../components/parent/NotificationEmptyState', () => ({ NotificationEmptyState: () => null }));
jest.mock('../../../components/parent/NotificationRow', () => {
  const { TouchableOpacity: TO, Text: T } = require('react-native');
  return {
    NotificationRow: ({ notification, onPress }: { notification: { id: string }; onPress: (n: unknown) => void }) => (
      <TO onPress={() => onPress(notification)}><T>{`row-${notification.id}`}</T></TO>
    ),
  };
});

import NotificationFeedScreen from '../NotificationFeedScreen';

beforeEach(() => {
  Object.values(mockNav).forEach((f) => f.mockClear());
  mockMarkRead.mockClear();
});

describe('NotificationFeedScreen — child_preview row', () => {
  it('resets the root into ParentApp with previewChildId (never navigate)', () => {
    mockItems = [{ id: 'n1', type: 'day1_routine_reminder', child_id: 'kid-1', family_id: 'fam1', entity_id: null }];
    const { getByText } = render(<NotificationFeedScreen />);
    fireEvent.press(getByText('row-n1'));
    expect(mockMarkRead).toHaveBeenCalledWith('n1');
    expect(mockNav.navigate).not.toHaveBeenCalled();
    expect(mockNav.reset).toHaveBeenCalledWith({
      index: 0,
      routes: [{ name: 'ParentApp', params: { screen: 'ParentDashboard', params: { previewChildId: 'kid-1' } } }],
    });
  });
});
