import { fireEvent, render } from '@testing-library/react-native';
import StatisticsScreen from '@/app/statistics';

const NBSP = String.fromCharCode(160);
const mockUseStatistics = jest.fn();

jest.mock('@/features/statistics/useStatistics', () => ({
  useStatistics: (period: string, date: Date) => mockUseStatistics(period, date),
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

describe('Statistics screen', () => {
  beforeEach(() => {
    mockUseStatistics.mockReset();
    mockUseStatistics.mockReturnValue({
      loading: false,
      data: {
        periodLabel: 'Mei 2026',
        income: 4580000,
        expense: 1703100,
        buckets: [
          { label: 'W1', expense: 100000 },
          { label: 'W2', expense: 200000 },
        ],
        categorySpending: [{ categoryId: 'c1', amount: 1703100, percent: 100 }],
      },
    });
  });

  it('shows the period totals and category breakdown', async () => {
    const { getByText, getAllByText } = await render(<StatisticsScreen />);

    expect(getByText('Mei 2026')).toBeTruthy();
    expect(getByText(`Rp${NBSP}4.580.000`)).toBeTruthy();
    // The fixture's single category accounts for 100% of expense, so this
    // exact amount legitimately renders more than once (summary card,
    // category card header total, and the category row itself) — assert
    // presence rather than a false uniqueness.
    expect(getAllByText(`Rp${NBSP}1.703.100`).length).toBeGreaterThan(0);
    expect(getByText('Food & Drink')).toBeTruthy();
    expect(getByText('100%')).toBeTruthy();
  });

  it('switches period via the segmented control', async () => {
    const { getByTestId } = await render(<StatisticsScreen />);

    await fireEvent.press(getByTestId('segment-week'));

    expect(mockUseStatistics.mock.calls[mockUseStatistics.mock.calls.length - 1][0]).toBe('week');
  });

  it('moves to a different period when the back arrow is tapped', async () => {
    const { getByTestId } = await render(<StatisticsScreen />);
    const initialDate = mockUseStatistics.mock.calls[0][1];

    await fireEvent.press(getByTestId('statistics-previous-period'));

    const laterDate = mockUseStatistics.mock.calls[mockUseStatistics.mock.calls.length - 1][1];
    expect(laterDate.getTime()).not.toBe(initialDate.getTime());
  });

  it('shows an empty state when there is no data for the period', async () => {
    mockUseStatistics.mockReturnValue({
      loading: false,
      data: {
        periodLabel: 'Mei 2026',
        income: 0,
        expense: 0,
        buckets: [],
        categorySpending: [],
      },
    });

    const { getByText } = await render(<StatisticsScreen />);

    expect(getByText('Belum ada data')).toBeTruthy();
  });
});
