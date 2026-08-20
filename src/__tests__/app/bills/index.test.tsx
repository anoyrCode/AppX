import { fireEvent, render } from '@testing-library/react-native';
import BillsScreen from '@/app/bills/index';
import type { BillProgress, BillStatus } from '@/features/bill/calculateBillStatus';

const NBSP = String.fromCharCode(160);
const mockUseBills = jest.fn();

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
}));

jest.mock('@/features/bill/useBills', () => ({
  useBills: () => mockUseBills(),
}));

function billProgress(
  id: string,
  name: string,
  overrides: Partial<{ status: BillStatus; recurrence: 'once' | 'monthly' }> = {}
): BillProgress {
  return {
    bill: {
      id,
      name,
      amount: 350000,
      dueDate: new Date(2026, 4, 24),
      recurrence: overrides.recurrence ?? 'once',
      recurrenceEndDate: null,
      maxPayments: null,
      notificationId: null,
      createdAt: new Date(),
    },
    paymentsCount: 0,
    nextDueDate: new Date(2026, 4, 24),
    status: overrides.status ?? 'upcoming',
    recurrenceEnded: false,
  };
}

describe('Bills list screen', () => {
  beforeEach(() => {
    mockUseBills.mockReset();
  });

  it('shows upcoming bills by default', async () => {
    mockUseBills.mockReturnValue({ progress: [billProgress('b1', 'Listrik PLN')], loading: false });

    const { getByText } = await render(<BillsScreen />);

    expect(getByText('Listrik PLN')).toBeTruthy();
    expect(getByText(`Rp${NBSP}350.000`)).toBeTruthy();
  });

  it('switches to the overdue tab', async () => {
    mockUseBills.mockReturnValue({
      progress: [
        billProgress('b1', 'Upcoming Bill'),
        billProgress('b2', 'Overdue Bill', { status: 'overdue' }),
      ],
      loading: false,
    });

    const { getByTestId, getByText, queryByText } = await render(<BillsScreen />);

    await fireEvent.press(getByTestId('segment-overdue'));

    expect(getByText('Overdue Bill')).toBeTruthy();
    expect(queryByText('Upcoming Bill')).toBeNull();
  });

  it('filters the recurring tab by bills that repeat, regardless of status', async () => {
    mockUseBills.mockReturnValue({
      progress: [
        billProgress('b1', 'One-off Bill'),
        billProgress('b2', 'Monthly Bill', { status: 'overdue', recurrence: 'monthly' }),
      ],
      loading: false,
    });

    const { getByTestId, getByText, queryByText } = await render(<BillsScreen />);

    await fireEvent.press(getByTestId('segment-recurring'));

    expect(getByText('Monthly Bill')).toBeTruthy();
    expect(queryByText('One-off Bill')).toBeNull();
  });

  it('navigates to the bill when tapped', async () => {
    mockUseBills.mockReturnValue({ progress: [billProgress('b1', 'Listrik PLN')], loading: false });

    const { getByTestId } = await render(<BillsScreen />);
    const { router } = require('expo-router');

    await fireEvent.press(getByTestId('bill-item-b1'));

    expect(router.push).toHaveBeenCalledWith({ pathname: '/bills/[id]', params: { id: 'b1' } });
  });
});
