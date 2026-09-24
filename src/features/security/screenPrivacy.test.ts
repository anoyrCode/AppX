const mockPrevent = jest.fn((..._args: unknown[]) => Promise.resolve());
const mockAllow = jest.fn((..._args: unknown[]) => Promise.resolve());

jest.mock('expo-screen-capture', () => ({
  preventScreenCaptureAsync: (...args: unknown[]) => mockPrevent(...args),
  allowScreenCaptureAsync: (...args: unknown[]) => mockAllow(...args),
}));

describe('applyScreenPrivacy', () => {
  let applyScreenPrivacy: (enabled: boolean) => Promise<void>;
  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    mockPrevent.mockReset();
    mockAllow.mockReset();
    mockPrevent.mockResolvedValue(undefined);
    mockAllow.mockResolvedValue(undefined);
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    // The module remembers whether it has blocked anything, so each test gets a
    // fresh copy rather than inheriting what the previous test left behind.
    jest.isolateModules(() => {
      applyScreenPrivacy = require('./screenPrivacy').applyScreenPrivacy;
    });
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

  it('never touches the native module when the setting has not been turned on', async () => {
    // This runs on every launch, with the setting off for nearly everyone. There
    // is nothing to lift, so there is no reason to load a native module at all —
    // and loading this one is not free: on Android 14+ it registers a
    // screen-capture callback the moment it is first used, which fails outright
    // where that permission is missing.
    await applyScreenPrivacy(false);
    await applyScreenPrivacy(false);

    expect(mockAllow).not.toHaveBeenCalled();
    expect(mockPrevent).not.toHaveBeenCalled();
  });

  it('lifts the block once, not again on every later "off"', async () => {
    await applyScreenPrivacy(true);
    await applyScreenPrivacy(false);
    await applyScreenPrivacy(false);

    expect(mockAllow).toHaveBeenCalledTimes(1);
  });

  it('can block again after having lifted it', async () => {
    await applyScreenPrivacy(true);
    await applyScreenPrivacy(false);
    await applyScreenPrivacy(true);

    expect(mockPrevent).toHaveBeenCalledTimes(2);
  });

  it('has nothing to lift when blocking failed, so turning it off does not call the native module', async () => {
    mockPrevent.mockRejectedValueOnce(new Error('boom'));
    await applyScreenPrivacy(true);

    await applyScreenPrivacy(false);

    expect(mockAllow).not.toHaveBeenCalled();
  });

  it('keeps trying to lift the block if lifting it failed', async () => {
    await applyScreenPrivacy(true);
    mockAllow.mockRejectedValueOnce(new Error('boom'));
    await applyScreenPrivacy(false);

    await applyScreenPrivacy(false);

    expect(mockAllow).toHaveBeenCalledTimes(2);
  });

  it('carries on rather than throwing when the native call fails', async () => {
    mockPrevent.mockRejectedValueOnce(new Error('boom'));

    await expect(applyScreenPrivacy(true)).resolves.toBeUndefined();
    expect(errorSpy).toHaveBeenCalled();
  });
});
