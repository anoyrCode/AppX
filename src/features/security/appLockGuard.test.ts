import { consumeRelockSuppression, SUPPRESSION_WINDOW_MS, suppressNextRelock } from './appLockGuard';

describe('appLockGuard', () => {
  beforeEach(() => {
    consumeRelockSuppression();
  });

  it('reports nothing when no trip away was announced', () => {
    expect(consumeRelockSuppression()).toBe(false);
  });

  it('reports an announced trip away, once', () => {
    suppressNextRelock(1000);

    expect(consumeRelockSuppression(1000)).toBe(true);
    expect(consumeRelockSuppression(1000)).toBe(false);
  });

  it('forgets the announcement once the window has passed', () => {
    // Launching an outside activity backgrounds the app almost at once. If it
    // has not by now, the announcement was for something that never left, and
    // must not be left lying around to swallow a real lock later.
    suppressNextRelock(1000);

    expect(consumeRelockSuppression(1000 + SUPPRESSION_WINDOW_MS)).toBe(false);
  });

  it('is still valid just inside the window', () => {
    suppressNextRelock(1000);

    expect(consumeRelockSuppression(1000 + SUPPRESSION_WINDOW_MS - 1)).toBe(true);
  });

  it('clears an expired announcement when it is checked', () => {
    suppressNextRelock(1000);
    consumeRelockSuppression(1000 + SUPPRESSION_WINDOW_MS + 1);

    expect(consumeRelockSuppression(1000 + 1)).toBe(false);
  });
});
