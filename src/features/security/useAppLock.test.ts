import { act, render, renderHook } from '@testing-library/react-native';
import { createElement, useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { consumeRelockSuppression, suppressNextRelock } from './appLockGuard';
import { IMMEDIATE_GRACE_MS, useAppLock } from './useAppLock';
import type { SecuritySettings } from './useSecuritySettings';

const LOCK_ON: SecuritySettings = {
  appLockEnabled: true,
  appLockTimeoutSeconds: 60,
  screenPrivacyEnabled: false,
};
const LOCK_OFF: SecuritySettings = { ...LOCK_ON, appLockEnabled: false };

interface Props {
  settings: SecuritySettings | null;
  active: boolean;
}

describe('useAppLock', () => {
  let now: number;
  let emit: (state: AppStateStatus) => void;

  beforeEach(() => {
    now = 1_000_000;
    jest.spyOn(Date, 'now').mockImplementation(() => now);
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
      emit = handler as (state: AppStateStatus) => void;
      return { remove: jest.fn() } as ReturnType<typeof AppState.addEventListener>;
    });
    consumeRelockSuppression();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  async function setup(initial: Props) {
    return renderHook(({ settings, active }: Props) => useAppLock(settings, active), {
      initialProps: initial,
    });
  }

  /** Leaves the app and returns after `ms`, as the OS reports it. */
  async function awayFor(ms: number) {
    await act(async () => {
      emit('background');
    });
    now += ms;
    await act(async () => {
      emit('active');
    });
  }

  it('is still checking until the settings have been read', async () => {
    const { result } = await setup({ settings: null, active: true });

    expect(result.current.checking).toBe(true);
    expect(result.current.mustGate).toBe(false);
  });

  it('does not check while onboarding is still showing', async () => {
    const { result } = await setup({ settings: null, active: false });

    expect(result.current.checking).toBe(false);
    expect(result.current.mustGate).toBe(false);
  });

  it('gates the whole app on a cold start when the lock is on', async () => {
    const { result } = await setup({ settings: LOCK_ON, active: true });

    expect(result.current).toMatchObject({ checking: false, mustGate: true, overlay: false });
  });

  it('never gates when the lock is off', async () => {
    const { result } = await setup({ settings: LOCK_OFF, active: true });

    expect(result.current).toMatchObject({ mustGate: false, overlay: false });
  });

  it('never gates during onboarding, even with the lock on', async () => {
    const { result } = await setup({ settings: LOCK_ON, active: false });

    expect(result.current.mustGate).toBe(false);
  });

  it('opens the gate once unlocked', async () => {
    const { result } = await setup({ settings: LOCK_ON, active: true });

    await act(async () => {
      result.current.unlock();
    });

    expect(result.current).toMatchObject({ mustGate: false, overlay: false });
  });

  it('stays open through a short trip to another app', async () => {
    const { result } = await setup({ settings: LOCK_ON, active: true });
    await act(async () => result.current.unlock());

    await awayFor(30_000);

    expect(result.current.overlay).toBe(false);
  });

  it('covers the live app once away past the timeout', async () => {
    const { result } = await setup({ settings: LOCK_ON, active: true });
    await act(async () => result.current.unlock());

    await awayFor(61_000);

    expect(result.current).toMatchObject({ overlay: true, mustGate: false });
  });

  it('lifts the cover again once unlocked', async () => {
    const { result } = await setup({ settings: LOCK_ON, active: true });
    await act(async () => result.current.unlock());
    await awayFor(61_000);

    await act(async () => result.current.unlock());

    expect(result.current.overlay).toBe(false);
  });

  it('honours a five-minute timeout', async () => {
    const { result } = await setup({
      settings: { ...LOCK_ON, appLockTimeoutSeconds: 300 },
      active: true,
    });
    await act(async () => result.current.unlock());

    await awayFor(200_000);
    expect(result.current.overlay).toBe(false);

    await awayFor(301_000);
    expect(result.current.overlay).toBe(true);
  });

  it('with "right away", forgives only a return quick enough to be a system dialog', async () => {
    const { result } = await setup({
      settings: { ...LOCK_ON, appLockTimeoutSeconds: 0 },
      active: true,
    });
    await act(async () => result.current.unlock());

    await awayFor(IMMEDIATE_GRACE_MS - 1);
    expect(result.current.overlay).toBe(false);

    await awayFor(IMMEDIATE_GRACE_MS);
    expect(result.current.overlay).toBe(true);
  });

  it('does not lock on a departure the app announced itself', async () => {
    const { result } = await setup({ settings: LOCK_ON, active: true });
    await act(async () => result.current.unlock());

    suppressNextRelock(now);
    await awayFor(600_000);

    expect(result.current.overlay).toBe(false);
  });

  it('uses up an announcement on the departure it was for, not the next one', async () => {
    const { result } = await setup({ settings: LOCK_ON, active: true });
    await act(async () => result.current.unlock());
    suppressNextRelock(now);
    await awayFor(600_000);

    await awayFor(61_000);

    expect(result.current.overlay).toBe(true);
  });

  it('locks if the clock was set back while away', async () => {
    const { result } = await setup({ settings: LOCK_ON, active: true });
    await act(async () => result.current.unlock());

    await awayFor(-3_600_000);

    expect(result.current.overlay).toBe(true);
  });

  it('does nothing about leaving while still on the cold-start gate', async () => {
    const { result } = await setup({ settings: LOCK_ON, active: true });

    await awayFor(600_000);

    expect(result.current).toMatchObject({ mustGate: true, overlay: false });
  });

  it('does not lock the user out the moment they switch the lock on from Settings', async () => {
    // They are inside the app, on the very screen that set the PIN: the shell
    // must not swap the whole app for the PIN screen from under them.
    const { result, rerender } = await setup({ settings: LOCK_OFF, active: true });

    await rerender({ settings: LOCK_ON, active: true });

    expect(result.current).toMatchObject({ mustGate: false, overlay: false });
  });

  it('never lets a render through with the gate closed while switching the lock on', async () => {
    // The check above only sees where things settle. What matters is what gets
    // *committed* on the way: one render with the lock on and nothing unlocked
    // would make the shell tear the whole app down, mid-way through the very
    // screen that set the PIN, before an effect could put it right. Effects
    // only run on commit, so recording from one sees exactly what reached the screen.
    const committed: boolean[] = [];
    function Probe({ settings }: { settings: SecuritySettings }) {
      const lock = useAppLock(settings, true);
      useEffect(() => {
        committed.push(lock.mustGate);
      });
      return null;
    }
    const { rerender } = await render(createElement(Probe, { settings: LOCK_OFF }));
    committed.length = 0;

    await rerender(createElement(Probe, { settings: LOCK_ON }));

    expect(committed.length).toBeGreaterThan(0);
    expect(committed).not.toContain(true);
  });

  it('does not treat the lock coming on after onboarding as a fresh switch-on', async () => {
    // Onboarding finishing flips `active`; on a cold start that must still gate.
    const { result, rerender } = await setup({ settings: LOCK_ON, active: false });

    await rerender({ settings: LOCK_ON, active: true });

    expect(result.current.mustGate).toBe(true);
  });

  it('drops the cover when the lock is switched off', async () => {
    const { result, rerender } = await setup({ settings: LOCK_ON, active: true });
    await act(async () => result.current.unlock());
    await awayFor(61_000);

    await rerender({ settings: LOCK_OFF, active: true });

    expect(result.current.overlay).toBe(false);
  });

  it('ignores the app returning when it never left', async () => {
    const { result } = await setup({ settings: LOCK_ON, active: true });
    await act(async () => result.current.unlock());

    await act(async () => {
      emit('active');
    });

    expect(result.current.overlay).toBe(false);
  });
});
