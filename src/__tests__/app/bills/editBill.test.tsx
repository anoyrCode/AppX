import { Alert } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import EditBillScreen from '@/app/bills/[id]';

const mockUpdateBill = jest.fn();
const mockRemoveBill = jest.fn();
const mockMarkPaid = jest.fn();
const mockBack = jest.fn();
const mockUseBills = jest.fn();

function sampleProgress(overrides: Partial<{ status: 'upcoming' | 'paid' | 'overdue' }> = {}) {
  return {
    bill: {
      id: 'b1',
      name: 'Listrik PLN',
      amount: 350000,
      dueDate: new Date(2026, 4, 24),
      recurrence: 'once' as const,
      recurrenceEndDate: null,
      maxPayments: null,
      notificationId: 'notif-1',
      createdAt: new Date(),
    },
    paymentsCount: 0,
    nextDueDate: new Date(2026, 4, 24),
    status: 'upcoming' as const,
    recurrenceEnded: false,
    ...overrides,
  };
}

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: 'b1' }),
  router: { back: () => mockBack() },
}));

jest.mock('@/features/bill/useBills', () => ({
  useBills: () => mockUseBills(),
}));

describe('Edit bill screen', () => {
  beforeEach(() => {
    mockUpdateBill.mockReset();
    mockRemoveBill.mockReset();
    mockMarkPaid.mockReset();
    mockBack.mockReset();
    mockUseBills.mockReset();
    mockUseBills.mockReturnValue({
      progress: [sampleProgress()],
      updateBill: mockUpdateBill,
      removeBill: mockRemoveBill,
      markPaid: mockMarkPaid,
    });
  });

  it('pre-fills the bill fields', async () => {
    const { getByTestId } = await render(<EditBillScreen />);

    expect(getByTestId('bill-form-name').props.value).toBe('Listrik PLN');
    expect(getByTestId('bill-form-amount').props.value).toBe('350000');
  });

  it('updates the bill on submit', async () => {
    const { getByTestId } = await render(<EditBillScreen />);

    await fireEvent.changeText(getByTestId('bill-form-name'), 'Listrik PLN Baru');
    await fireEvent.press(getByTestId('bill-form-submit'));

    await waitFor(() =>
      expect(mockUpdateBill).toHaveBeenCalledWith(
        'b1',
        expect.objectContaining({ name: 'Listrik PLN Baru' })
      )
    );
  });

  it('deletes the bill when confirmed', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, buttons) => {
      buttons?.find((button) => button.style === 'destructive')?.onPress?.();
    });

    const { getByTestId } = await render(<EditBillScreen />);
    await fireEvent.press(getByTestId('bill-form-delete'));

    await waitFor(() => expect(mockRemoveBill).toHaveBeenCalledWith('b1'));

    alertSpy.mockRestore();
  });

  it('marks the bill paid', async () => {
    const { getByTestId } = await render(<EditBillScreen />);

    await fireEvent.press(getByTestId('bill-mark-paid'));

    await waitFor(() => expect(mockMarkPaid).toHaveBeenCalledWith('b1'));
  });

  it('records a single payment when "Tandai Lunas" is tapped twice', async () => {
    // A second payment advances a recurring bill one more cycle, silently
    // skipping a month the user never paid.
    const { getByTestId } = await render(<EditBillScreen />);

    await fireEvent.press(getByTestId('bill-mark-paid'));
    await fireEvent.press(getByTestId('bill-mark-paid'));

    await waitFor(() => expect(mockMarkPaid).toHaveBeenCalledTimes(1));
  });

  it('hides the mark-paid action once the bill is already paid', async () => {
    mockUseBills.mockReturnValue({
      progress: [sampleProgress({ status: 'paid' })],
      updateBill: mockUpdateBill,
      removeBill: mockRemoveBill,
      markPaid: mockMarkPaid,
    });

    const { queryByTestId } = await render(<EditBillScreen />);

    expect(queryByTestId('bill-mark-paid')).toBeNull();
  });
});
