import { renderHook } from '@testing-library/react-native';

import { SUBMIT_COOLDOWN_MS, useSubmitGuard } from './use-submit-guard';

describe('useSubmitGuard', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 8, 24, 10, 0, 0));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('runs the first action', async () => {
    const { result } = await renderHook(() => useSubmitGuard());
    const action = jest.fn();

    await result.current(action);

    expect(action).toHaveBeenCalledTimes(1);
  });

  it('ignores a repeat call inside the cooldown, even after the first has finished', async () => {
    const { result } = await renderHook(() => useSubmitGuard());
    const action = jest.fn();

    await result.current(action);
    jest.advanceTimersByTime(SUBMIT_COOLDOWN_MS - 1);
    await result.current(action);

    expect(action).toHaveBeenCalledTimes(1);
  });

  it('lets a call through once the cooldown has passed', async () => {
    const { result } = await renderHook(() => useSubmitGuard());
    const action = jest.fn();

    await result.current(action);
    jest.advanceTimersByTime(SUBMIT_COOLDOWN_MS);
    await result.current(action);

    expect(action).toHaveBeenCalledTimes(2);
  });

  it('ignores calls while an action is still pending, however long it takes', async () => {
    const { result } = await renderHook(() => useSubmitGuard());
    let finish: () => void = () => undefined;
    const slow = jest.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        })
    );
    const second = jest.fn();

    const first = result.current(slow);
    jest.advanceTimersByTime(SUBMIT_COOLDOWN_MS * 10);
    await result.current(second);
    expect(second).not.toHaveBeenCalled();

    finish();
    await first;
  });

  it('accepts a call after a failed action once the cooldown has passed, and passes the error on', async () => {
    const { result } = await renderHook(() => useSubmitGuard());
    const failing = jest.fn(() => Promise.reject(new Error('disk full')));
    const retry = jest.fn();

    await expect(result.current(failing)).rejects.toThrow('disk full');
    jest.advanceTimersByTime(SUBMIT_COOLDOWN_MS);
    await result.current(retry);

    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('is not wedged by the clock being set back', async () => {
    const { result } = await renderHook(() => useSubmitGuard());
    const action = jest.fn();

    await result.current(action);
    // e.g. the user or the network corrects a wrong clock by an hour.
    jest.setSystemTime(new Date(2026, 8, 24, 9, 0, 0));
    await result.current(action);

    expect(action).toHaveBeenCalledTimes(2);
  });
});
