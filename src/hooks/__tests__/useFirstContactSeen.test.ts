/**
 * useFirstContactSeen — per-childId "first-contact moment shown" flag.
 * Mark-on-shown must NOT hide the moment for the current session; failures
 * must never block.
 */
import { renderHook, waitFor, act } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFirstContactSeen } from '../useFirstContactSeen';

const store: Record<string, string> = {};
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(),
    setItem: jest.fn(),
  },
}));

const getItem = AsyncStorage.getItem as jest.Mock;
const setItem = AsyncStorage.setItem as jest.Mock;

describe('useFirstContactSeen', () => {
  beforeEach(() => {
    for (const k of Object.keys(store)) delete store[k];
    getItem.mockReset();
    setItem.mockReset();
    getItem.mockImplementation((k: string) => Promise.resolve(store[k] ?? null));
    setItem.mockImplementation((k: string, v: string) => {
      store[k] = v;
      return Promise.resolve();
    });
    jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    (console.warn as jest.Mock).mockRestore();
  });

  it('null childId → not loading, treated as seen, no read/write', async () => {
    const { result } = renderHook(() => useFirstContactSeen(null));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.seen).toBe(true);
    expect(getItem).not.toHaveBeenCalled();
    await act(async () => {
      await result.current.markSeen();
    });
    expect(setItem).not.toHaveBeenCalled();
  });

  it('fresh child (no stored flag) → seen=false after load, reads the per-childId key', async () => {
    const { result } = renderHook(() => useFirstContactSeen('child-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.seen).toBe(false);
    expect(getItem).toHaveBeenCalledWith('firstContact.seen.child-1');
  });

  it('previously seen (stored "1") → seen=true', async () => {
    store['firstContact.seen.child-1'] = '1';
    const { result } = renderHook(() => useFirstContactSeen('child-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.seen).toBe(true);
  });

  it('markSeen persists the flag but does NOT flip seen (stays visible this session)', async () => {
    const { result } = renderHook(() => useFirstContactSeen('child-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.seen).toBe(false);

    await act(async () => {
      await result.current.markSeen();
    });

    expect(setItem).toHaveBeenCalledWith('firstContact.seen.child-1', '1');
    expect(store['firstContact.seen.child-1']).toBe('1');
    expect(result.current.seen).toBe(false); // mark-on-shown must not self-hide
  });

  it('is per-childId: one child seen does not mark another', async () => {
    store['firstContact.seen.child-A'] = '1';
    const { result: a } = renderHook(() => useFirstContactSeen('child-A'));
    const { result: b } = renderHook(() => useFirstContactSeen('child-B'));
    await waitFor(() => expect(a.current.loading).toBe(false));
    await waitFor(() => expect(b.current.loading).toBe(false));
    expect(a.current.seen).toBe(true);
    expect(b.current.seen).toBe(false);
  });

  it('read failure → defaults to not-seen (shows once), does not crash', async () => {
    getItem.mockRejectedValueOnce(new Error('read boom'));
    const { result } = renderHook(() => useFirstContactSeen('child-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.seen).toBe(false);
  });

  it('write failure → markSeen resolves, does not throw or re-block the session', async () => {
    setItem.mockRejectedValueOnce(new Error('write boom'));
    const { result } = renderHook(() => useFirstContactSeen('child-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      await expect(result.current.markSeen()).resolves.toBeUndefined();
    });
    expect(result.current.seen).toBe(false);
  });
});
