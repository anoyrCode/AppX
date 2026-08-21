import { fireEvent, render } from '@testing-library/react-native';
import StatisticsScreen from '@/app/statistics';

const NBSP = String.fromCharCode(160);
const mockUseStatistics = jest.fn();

jest.mock('@/features/statistics/useStatistics', () => ({
  useStatistics: (period: string, date: Date) => mockUseStatistics(period, date),
}));

const mockUseCategories = jest.fn();

jest.mock('@/features/category/useCategories', () => ({
  useCategories: () => mockUseCategories(),
}));

describe('Statistics screen', () => {
  beforeEach(() => {
    mockUseStatistics.mockReset();
    mockUseCategories.mockReset();
    mockUseCategories.mockReturnValue({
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
      loading: false,
    });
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

  it('falls back to "Kategori terhapus" for a category that no longer exists', async () => {
    mockUseStatistics.mockReturnValue({
      loading: false,
      data: {
        periodLabel: 'Mei 2026',
        income: 0,
        expense: 500000,
        buckets: [],
        categorySpending: [{ categoryId: 'deleted-category', amount: 500000, percent: 100 }],
      },
    });

    const { getByText } = await render(<StatisticsScreen />);

    expect(getByText('Kategori terhapus')).toBeTruthy();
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

  describe('month navigation at a month-end boundary', () => {
    // Regression test for a bug where shiftReferenceDate() called addMonths()
    // directly on the full reference date (day-of-month included).
    // Date.setMonth silently overflows into a neighbouring month when the
    // current day-of-month doesn't exist there (e.g. Oct 31 minus one month
    // lands on Oct 1 — a no-op — and Oct 31 plus one month lands on Dec 1,
    // skipping November). The previous test only asserted the date *changed*,
    // which passed even with that bug, so it would not have caught this.
    afterEach(() => {
      jest.useRealTimers();
    });

    it('steps to the adjacent month, not the same month or a skipped one', async () => {
      jest.useFakeTimers({
        doNotFake: [
          'setTimeout',
          'clearTimeout',
          'setInterval',
          'clearInterval',
          'setImmediate',
          'clearImmediate',
          'nextTick',
          'hrtime',
          'performance',
          'queueMicrotask',
          'requestAnimationFrame',
          'cancelAnimationFrame',
          'requestIdleCallback',
          'cancelIdleCallback',
        ],
      });
      // October has 31 days; both neighbouring months (Sep, Nov) have 30 —
      // exactly the overflow condition the bug depends on.
      jest.setSystemTime(new Date(2026, 9, 31));

      const { getByTestId } = await render(<StatisticsScreen />);

      await fireEvent.press(getByTestId('statistics-next-period'));
      const nextDate = mockUseStatistics.mock.calls[mockUseStatistics.mock.calls.length - 1][1];
      expect(nextDate.getFullYear()).toBe(2026);
      expect(nextDate.getMonth()).toBe(10); // November — not skipped to December.

      await fireEvent.press(getByTestId('statistics-previous-period'));
      await fireEvent.press(getByTestId('statistics-previous-period'));
      const previousDate = mockUseStatistics.mock.calls[mockUseStatistics.mock.calls.length - 1][1];
      expect(previousDate.getFullYear()).toBe(2026);
      expect(previousDate.getMonth()).toBe(8); // September — not stuck back in October.
    });
  });
});
