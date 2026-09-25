import { suppressNextRelock } from '@/features/security/appLockGuard';
import { formatCurrency } from '@/lib/formatCurrency';
import type { ReportData } from './calculateReportData';

export interface ReportCategoryInfo {
  name: string;
  color: string;
}

/**
 * Category names are typed by the user or come from an imported backup file,
 * and the PDF is rendered by a WebView — unescaped, a name is markup there.
 */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildReportHtml(
  data: ReportData,
  periodLabel: string,
  categoryById: Map<string, ReportCategoryInfo>
): string {
  const rows = data.categorySpending
    .map((entry) => {
      const name = categoryById.get(entry.categoryId)?.name ?? 'Kategori terhapus';
      return `<tr><td>${escapeHtml(name)}</td><td>${formatCurrency(entry.amount)}</td><td>${entry.percent}%</td></tr>`;
    })
    .join('');

  return `<html><body style="font-family: sans-serif; padding: 24px;">
    <h1>AppX &mdash; Laporan Keuangan</h1>
    <h2>${escapeHtml(periodLabel)}</h2>
    <p>Income: ${formatCurrency(data.income)}</p>
    <p>Expense: ${formatCurrency(data.expense)}</p>
    <p>Saving: ${formatCurrency(data.saving)}</p>
    <h3>Pengeluaran per Kategori</h3>
    <table border="1" cellpadding="8" cellspacing="0" style="width: 100%; border-collapse: collapse;">
      <thead><tr><th>Kategori</th><th>Jumlah</th><th>Persen</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </body></html>`;
}

export async function generateReportPdf(
  data: ReportData,
  periodLabel: string,
  categoryById: Map<string, ReportCategoryInfo>
): Promise<void> {
  // Required here rather than at the top of the file: these are native modules,
  // and a build without them throws on import. At module scope that would stop
  // this file evaluating and take the Reports screen down with it, rather than
  // just the export button. buildReportHtml above needs neither, so it stays
  // usable and testable either way.
  const Print = require('expo-print') as typeof import('expo-print');
  const Sharing = require('expo-sharing') as typeof import('expo-sharing');

  const html = buildReportHtml(data, periodLabel, categoryById);
  const { uri } = await Print.printToFileAsync({ html });
  // The share sheet is an activity of its own: leaving for it must not count as
  // leaving the app.
  suppressNextRelock();
  await Sharing.shareAsync(uri);
}
