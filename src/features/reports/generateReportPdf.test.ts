const mockPrintToFileAsync = jest.fn((..._args: unknown[]) => Promise.resolve({ uri: 'file:///report.pdf' }));
const mockShareAsync = jest.fn((..._args: unknown[]) => Promise.resolve());

jest.mock('expo-print', () => ({
  printToFileAsync: (...args: unknown[]) => mockPrintToFileAsync(...args),
}));
jest.mock('expo-sharing', () => ({
  shareAsync: (...args: unknown[]) => mockShareAsync(...args),
}));

import { buildReportHtml, generateReportPdf } from './generateReportPdf';
import type { ReportData } from './calculateReportData';
import { consumeRelockSuppression } from '../security/appLockGuard';

function reportData(overrides: Partial<ReportData> = {}): ReportData {
  return {
    periodLabel: 'Mei 2026',
    income: 500000,
    expense: 120000,
    saving: 380000,
    categorySpending: [{ categoryId: 'c1', amount: 120000, percent: 100 }],
    ...overrides,
  };
}

describe('buildReportHtml', () => {
  it('includes the period label and formatted totals', () => {
    const html = buildReportHtml(reportData(), 'Mei 2026', new Map());

    expect(html).toContain('Mei 2026');
    expect(html).toContain('500.000');
    expect(html).toContain('120.000');
    expect(html).toContain('380.000');
  });

  it('shows the real category name when known', () => {
    const html = buildReportHtml(
      reportData(),
      'Mei 2026',
      new Map([['c1', { name: 'Food & Drink', color: '#1F9D55' }]])
    );

    expect(html).toContain('Food & Drink');
  });

  it('falls back to "Kategori terhapus" for a category that no longer exists', () => {
    const html = buildReportHtml(reportData(), 'Mei 2026', new Map());

    expect(html).toContain('Kategori terhapus');
  });
});

describe('generateReportPdf', () => {
  beforeEach(() => {
    mockPrintToFileAsync.mockClear();
    mockShareAsync.mockClear();
  });

  it('prints the built HTML to a file and shares the resulting file', async () => {
    await generateReportPdf(reportData(), 'Mei 2026', new Map());

    expect(mockPrintToFileAsync).toHaveBeenCalledTimes(1);
    const printArgs = mockPrintToFileAsync.mock.calls[0][0] as { html: string };
    expect(printArgs.html).toContain('Mei 2026');
    expect(mockShareAsync).toHaveBeenCalledWith('file:///report.pdf');
  });
});

describe('generateReportPdf and the app lock', () => {
  it('announces the share sheet, so coming back from it does not lock the app', async () => {
    consumeRelockSuppression();

    await generateReportPdf(reportData(), 'Mei 2026', new Map());

    expect(consumeRelockSuppression()).toBe(true);
  });
});
