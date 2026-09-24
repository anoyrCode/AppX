const mockPrevent = jest.fn((..._args: unknown[]) => Promise.resolve());
const mockAllow = jest.fn((..._args: unknown[]) => Promise.resolve());

jest.mock('expo-screen-capture', () => ({
  preventScreenCaptureAsync: (...args: unknown[]) => mockPrevent(...args),
  allowScreenCaptureAsync: (...args: unknown[]) => mockAllow(...args),
}));

import { applyScreenPrivacy } from './screenPrivacy';

describe('applyScreenPrivacy', () => {
  let errorSpy: jest.SpyInstance;
  beforeEach(() => {
    mockPrevent.mockClear();
    mockAllow.mockClear();
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    errorSpy.mockRestore();
  });

  it('blocks screenshots and blanks the recent-apps preview when turned on', async () => {
    await applyScreenPrivacy(true);

    expect(mockPrevent).toHaveBeenCalledTimes(1);
    expect(mockAllow).not.toHaveBeenCalled();
  });

  it('allows them again when turned off, using the same key it blocked with', async () => {
    await applyScreenPrivacy(true);
    await applyScreenPrivacy(false);

    expect(mockAllow).toHaveBeenCalledTimes(1);
    expect(mockAllow.mock.calls[0][0]).toBe(mockPrevent.mock.calls[0][0]);
  });

  it('carries on rather than throwing when the native call fails', async () => {
    mockPrevent.mockRejectedValueOnce(new Error('boom'));

    await expect(applyScreenPrivacy(true)).resolves.toBeUndefined();
    expect(errorSpy).toHaveBeenCalled();
  });
});
