import { formatCurrency } from './formatCurrency';

const NBSP = String.fromCharCode(160);

describe('formatCurrency', () => {
  it('formats a positive amount as Indonesian Rupiah', () => {
    expect(formatCurrency(320000)).toBe(`Rp${NBSP}320.000`);
  });

  it('formats a negative amount with a leading minus sign', () => {
    expect(formatCurrency(-230000)).toBe(`-Rp${NBSP}230.000`);
  });

  it('formats zero', () => {
    expect(formatCurrency(0)).toBe(`Rp${NBSP}0`);
  });

  it('reuses one formatter instead of constructing a new one on every call', () => {
    // Intl.NumberFormat's constructor resolves locale data and is measurably
    // expensive — roughly 90x a cached instance's .format() call in a quick
    // benchmark. This is called from every visible row of every list on
    // screen, so rebuilding it per call is a real, provable source of jank
    // during scrolling, not a theoretical one.
    //
    // The formatter is built once at module load, so the spy has to be in
    // place before a fresh copy of the module is required — installing it
    // inside the test body, after the top-of-file import already ran, would
    // miss that one construction entirely.
    const constructorSpy = jest.spyOn(Intl, 'NumberFormat');

    jest.isolateModules(() => {
      const fresh = require('./formatCurrency') as typeof import('./formatCurrency');
      fresh.formatCurrency(1000);
      fresh.formatCurrency(2000);
      fresh.formatCurrency(3000);
    });

    expect(constructorSpy).toHaveBeenCalledTimes(1);
    constructorSpy.mockRestore();
  });
});
