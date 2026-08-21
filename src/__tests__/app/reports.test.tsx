import { Alert } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import ReportsScreen from '@/app/reports';

const NBSP = String.fromCharCode(160);
const mockUseReportData = jest.fn();
const mockGenerateReportPdf = jest.fn();

jest.mock('@/features/reports/useReportData', () => ({
  useReportData: (period: string, date: Date) => mockUseReportData(period, date),
}));

jest.mock('@/features/reports/generateReportPdf', () => ({
  generateReportPdf: (...args: unknown[]) => mockGenerateReportPdf(...args),
}));

// DonutChart's own test already covers its prop-mapping to react-native-gifted-charts
// (donut-chart.test.tsx). That third-party package ships raw ESM in one of its
// dependencies (gifted-charts-core) that Jest's default transform can't parse, so
// pulling in the real component here would fail for a reason unrelated to what this
// screen test verifies. Stub it down to just its testID, like BarChart needed no
// stubbing in Statistics' screen test because it had no external dependency.
jest.mock('@/components/ui/donut-chart', () => ({
  DonutChart: (props: { testID?: string }) => {
    const { View } = require('react-native');
    return <View testID={props.testID} />;
  },
}));

jest.mock('@/features/category/useCategories', () => ({
  useCategories: () => ({
    loading: false,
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

describe('Reports screen', () => {
  beforeEach(() => {
    mockUseReportData.mockReset();
    mockGenerateReportPdf.mockReset();
    mockGenerateReportPdf.mockResolvedValue(undefined);
    mockUseReportData.mockReturnValue({
      loading: false,
      data: {
        periodLabel: 'Mei 2026',
        income: 4580000,
        expense: 1703100,
        saving: 2876900,
        categorySpending: [{ categoryId: 'c1', amount: 1703100, percent: 100 }],
      },
    });
  });

  it('shows the period totals and category breakdown', async () => {
    const { getByText } = await render(<ReportsScreen />);

    expect(getByText('Mei 2026')).toBeTruthy();
    expect(getByText(`Rp${NBSP}4.580.000`)).toBeTruthy();
    expect(getByText(`Rp${NBSP}2.876.900`)).toBeTruthy();
    expect(getByText('Food & Drink')).toBeTruthy();
  });

  it('switches period via the segmented control', async () => {
    const { getByTestId } = await render(<ReportsScreen />);

    await fireEvent.press(getByTestId('segment-year'));

    expect(mockUseReportData.mock.calls[mockUseReportData.mock.calls.length - 1][0]).toBe('year');
  });

  it('moves to a different period when the back arrow is tapped', async () => {
    const { getByTestId } = await render(<ReportsScreen />);
    const initialDate = mockUseReportData.mock.calls[0][1];

    await fireEvent.press(getByTestId('reports-previous-period'));

    const laterDate = mockUseReportData.mock.calls[mockUseReportData.mock.calls.length - 1][1];
    expect(laterDate.getTime()).not.toBe(initialDate.getTime());
  });

  it('shows an empty state and hides the export button when there is no data', async () => {
    mockUseReportData.mockReturnValue({
      loading: false,
      data: { periodLabel: 'Mei 2026', income: 0, expense: 0, saving: 0, categorySpending: [] },
    });

    const { getByText, queryByTestId } = await render(<ReportsScreen />);

    expect(getByText('Belum ada data')).toBeTruthy();
    expect(queryByTestId('reports-export-pdf')).toBeNull();
  });

  it('falls back to "Kategori terhapus" for a category that no longer exists', async () => {
    mockUseReportData.mockReturnValue({
      loading: false,
      data: {
        periodLabel: 'Mei 2026',
        income: 4580000,
        expense: 1703100,
        saving: 2876900,
        categorySpending: [{ categoryId: 'deleted-category', amount: 1703100, percent: 100 }],
      },
    });

    const { getByText } = await render(<ReportsScreen />);

    expect(getByText('Kategori terhapus')).toBeTruthy();
  });

  it('shows a text fallback instead of the chart for an income-only period', async () => {
    mockUseReportData.mockReturnValue({
      loading: false,
      data: { periodLabel: 'Mei 2026', income: 4580000, expense: 0, saving: 4580000, categorySpending: [] },
    });

    const { getByText, queryByTestId } = await render(<ReportsScreen />);

    expect(getByText('Belum ada pengeluaran pada periode ini.')).toBeTruthy();
    expect(queryByTestId('reports-chart')).toBeNull();
    // The period itself isn't "empty" (there's income), so export stays available.
    expect(queryByTestId('reports-export-pdf')).toBeTruthy();
  });

  it('exports a PDF when the button is pressed', async () => {
    const { getByTestId } = await render(<ReportsScreen />);

    await fireEvent.press(getByTestId('reports-export-pdf'));

    await waitFor(() => expect(mockGenerateReportPdf).toHaveBeenCalledTimes(1));
    expect(mockGenerateReportPdf.mock.calls[0][1]).toBe('Mei 2026');
  });

  it('shows an alert when PDF export fails', async () => {
    mockGenerateReportPdf.mockRejectedValue(new Error('disk full'));
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

    const { getByTestId } = await render(<ReportsScreen />);
    await fireEvent.press(getByTestId('reports-export-pdf'));

    await waitFor(() => expect(alertSpy).toHaveBeenCalled());
    alertSpy.mockRestore();
  });
});
