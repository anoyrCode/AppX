import { act } from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import AddTransactionScreen from '@/app/add';

const mockCreateTransaction = jest.fn();
const mockBack = jest.fn();
let mockFocusCallback: (() => void) | undefined;

jest.mock('expo-router', () => ({
  router: { back: () => mockBack() },
  // Stands in for "runs each time the screen gains focus". Kept so a test can
  // fire it again to imitate coming back to the tab; on mount it runs once,
  // like the real thing.
  useFocusEffect: (callback: () => void) => {
    mockFocusCallback = callback;
    require('react').useEffect(callback, [callback]);
  },
}));

jest.mock('@/features/transaction/useTransactions', () => ({
  useTransactions: () => ({ createTransaction: mockCreateTransaction }),
}));

jest.mock('@/features/wallet/useWallets', () => ({
  useWallets: () => ({
    wallets: [
      { id: 'w1', name: 'Cash', type: 'cash', initialBalance: 0, balance: 0, createdAt: new Date() },
    ],
  }),
}));

jest.mock('@/features/category/useCategories', () => ({
  useCategories: () => ({
    categories: [
      {
        id: 'c1',
        name: 'Food & Drink',
        icon: 'restaurant',
        color: '#1F9D55',
        type: 'expense',
        createdAt: new Date(),
      },
    ],
  }),
}));

type Queries = ReturnType<typeof render> extends Promise<infer R> ? R : never;

async function fillAndSubmit({ getByTestId }: Queries) {
  await fireEvent.changeText(getByTestId('transaction-form-amount'), '25000');
  await fireEvent.changeText(getByTestId('transaction-form-note'), 'kopi pagi');
  await fireEvent.press(getByTestId('transaction-form-category-trigger'));
  await fireEvent.press(getByTestId('transaction-form-category-option-c1'));
  await fireEvent.press(getByTestId('transaction-form-wallet-trigger'));
  await fireEvent.press(getByTestId('transaction-form-wallet-option-w1'));
  await fireEvent.press(getByTestId('transaction-form-submit'));
}

describe('Add transaction screen', () => {
  beforeEach(() => {
    mockCreateTransaction.mockReset();
    mockBack.mockReset();
    mockFocusCallback = undefined;
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('records the transaction and navigates back', async () => {
    const { getByTestId } = await render(<AddTransactionScreen />);

    await fireEvent.changeText(getByTestId('transaction-form-amount'), '25000');
    await fireEvent.press(getByTestId('transaction-form-category-trigger'));
    await fireEvent.press(getByTestId('transaction-form-category-option-c1'));
    await fireEvent.press(getByTestId('transaction-form-wallet-trigger'));
    await fireEvent.press(getByTestId('transaction-form-wallet-option-w1'));
    await fireEvent.press(getByTestId('transaction-form-submit'));

    await waitFor(() =>
      expect(mockCreateTransaction).toHaveBeenCalledWith(
        expect.objectContaining({ amount: 25000, categoryId: 'c1', walletId: 'w1' })
      )
    );
  });

  // This screen is a tab, and tabs stay mounted after `router.back()` — so
  // whatever the form holds is still there the next time "+" is tapped.
  it('shows a blank form again after a transaction has been saved', async () => {
    const queries = await render(<AddTransactionScreen />);

    await fillAndSubmit(queries);

    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    await waitFor(() => expect(queries.getByTestId('transaction-form-amount').props.value).toBe(''));
    expect(queries.getByTestId('transaction-form-note').props.value).toBe('');
  });

  describe('across midnight', () => {
    // Only Date is faked: the async rendering still needs the real timers.
    const ONLY_DATE = {
      doNotFake: [
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
        'setImmediate',
        'clearImmediate',
        'nextTick',
        'queueMicrotask',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'performance',
      ] as const,
    };

    it('picks "Hari ini" again when the tab is focused on a new day', async () => {
      jest.useFakeTimers({ ...ONLY_DATE, doNotFake: [...ONLY_DATE.doNotFake], now: new Date(2026, 8, 24, 22, 0) });
      const { getByTestId } = await render(<AddTransactionScreen />);
      await fireEvent.changeText(getByTestId('transaction-form-amount'), '999');

      jest.setSystemTime(new Date(2026, 8, 25, 8, 0));
      await act(async () => {
        mockFocusCallback?.();
      });

      expect(getByTestId('transaction-form-amount').props.value).toBe('');
      expect(getByTestId('transaction-form-date-Hari ini').props.accessibilityState.selected).toBe(true);
    });

    it('keeps a half-typed entry when the tab is focused again the same day', async () => {
      jest.useFakeTimers({ ...ONLY_DATE, doNotFake: [...ONLY_DATE.doNotFake], now: new Date(2026, 8, 24, 10, 0) });
      const { getByTestId } = await render(<AddTransactionScreen />);
      await fireEvent.changeText(getByTestId('transaction-form-amount'), '999');

      jest.setSystemTime(new Date(2026, 8, 24, 18, 0));
      await act(async () => {
        mockFocusCallback?.();
      });

      expect(getByTestId('transaction-form-amount').props.value).toBe('999');
    });
  });
});
