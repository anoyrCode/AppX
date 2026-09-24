// Typed as the real result, or mockResolvedValue({ ok: false, reason, ... }) is rejected.
type MockPinCheck =
  | { ok: true }
  | { ok: false; reason: 'wrong' | 'locked'; failed: number; lockedUntil: number };
const mockVerifyPin = jest.fn(
  (..._args: unknown[]): Promise<MockPinCheck> => Promise.resolve({ ok: true })
);
const mockGetLockout = jest.fn((..._args: unknown[]) => Promise.resolve({ failed: 0, lockedUntil: 0 }));
jest.mock('@/features/security/pinStore', () => ({
  verifyPin: (...args: unknown[]) => mockVerifyPin(...args),
  getLockout: (...args: unknown[]) => mockGetLockout(...args),
}));

import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { PinVerify } from './PinVerify';

type Queries = ReturnType<typeof render> extends Promise<infer R> ? R : never;

async function type({ getByTestId }: Queries, digits: string) {
  for (const digit of digits) {
    await fireEvent.press(getByTestId(`pin-key-${digit}`));
  }
}

describe('PinVerify', () => {
  beforeEach(() => {
    mockVerifyPin.mockReset();
    mockGetLockout.mockReset();
    mockGetLockout.mockResolvedValue({ failed: 0, lockedUntil: 0 });
  });

  it('reports a right PIN', async () => {
    mockVerifyPin.mockResolvedValue({ ok: true });
    const onVerified = jest.fn();
    const queries = await render(<PinVerify title="Masukkan PIN" onVerified={onVerified} />);

    await type(queries, '123456');

    await waitFor(() => expect(onVerified).toHaveBeenCalledTimes(1));
    expect(mockVerifyPin).toHaveBeenCalledWith('123456');
  });

  it('says so when the PIN is wrong, and does not open', async () => {
    mockVerifyPin.mockResolvedValue({ ok: false, reason: 'wrong', failed: 1, lockedUntil: 0 });
    const onVerified = jest.fn();
    const queries = await render(<PinVerify title="Masukkan PIN" onVerified={onVerified} />);

    await type(queries, '000000');

    await waitFor(() => expect(queries.getByText('PIN salah')).toBeTruthy());
    expect(onVerified).not.toHaveBeenCalled();
  });

  it('shows the wait, and stops taking digits, once attempts are locked out', async () => {
    mockVerifyPin.mockResolvedValue({
      ok: false,
      reason: 'wrong',
      failed: 5,
      lockedUntil: Date.now() + 30_000,
    });
    const queries = await render(<PinVerify title="Masukkan PIN" onVerified={jest.fn()} />);

    await type(queries, '000000');

    await waitFor(() => expect(queries.getByText(/Coba lagi dalam 0:(29|30)/)).toBeTruthy());
    mockVerifyPin.mockClear();
    await type(queries, '123456');
    expect(mockVerifyPin).not.toHaveBeenCalled();
  });

  it('shows a lockout left over from an earlier session as soon as it opens', async () => {
    mockGetLockout.mockResolvedValue({ failed: 6, lockedUntil: Date.now() + 60_000 });

    const { findByText } = await render(<PinVerify title="Masukkan PIN" onVerified={jest.fn()} />);

    expect(await findByText(/Coba lagi dalam (0:5\d|1:00)/)).toBeTruthy();
  });

  it('reports a problem reading the store rather than failing silently', async () => {
    mockVerifyPin.mockRejectedValue(new Error('keystore gone'));
    const queries = await render(<PinVerify title="Masukkan PIN" onVerified={jest.fn()} />);

    await type(queries, '123456');

    await waitFor(() => expect(queries.getByText(/Tidak bisa memeriksa PIN/)).toBeTruthy());
  });
});
