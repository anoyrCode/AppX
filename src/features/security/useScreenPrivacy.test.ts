const mockApplyScreenPrivacy = jest.fn((..._args: unknown[]) => Promise.resolve());
jest.mock('./screenPrivacy', () => ({
  applyScreenPrivacy: (...args: unknown[]) => mockApplyScreenPrivacy(...args),
}));

import { renderHook } from '@testing-library/react-native';
import { useScreenPrivacy } from './useScreenPrivacy';

describe('useScreenPrivacy', () => {
  beforeEach(() => {
    mockApplyScreenPrivacy.mockClear();
  });

  it('does nothing until the setting is known', async () => {
    await renderHook(() => useScreenPrivacy(null));

    expect(mockApplyScreenPrivacy).not.toHaveBeenCalled();
  });

  it('applies the setting once it is known', async () => {
    await renderHook(() => useScreenPrivacy(true));

    expect(mockApplyScreenPrivacy).toHaveBeenCalledWith(true);
  });

  it('follows the setting when it changes', async () => {
    const { rerender } = await renderHook(({ on }: { on: boolean }) => useScreenPrivacy(on), {
      initialProps: { on: true },
    });

    await rerender({ on: false });

    expect(mockApplyScreenPrivacy).toHaveBeenLastCalledWith(false);
  });
});
