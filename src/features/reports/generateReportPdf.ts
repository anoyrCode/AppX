import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import { formatCurrency } from '@/lib/formatCurrency';
import type { ReportData } from './calculateReportData';

export interface ReportCategoryInfo {
  name: string;
  color: string;
}

export function buildReportHtml(
  data: ReportData,
  periodLabel: string,
  categoryById: Map<string, ReportCategoryInfo>
): string {
  const rows = data.categorySpending
    .map((entry) => {
      const name = categoryById.get(entry.categoryId)?.name ?? 'Kategori terhapus';
      return `<tr><td>${name}</td><td>${formatCurrency(entry.amount)}</td><td>${entry.percent}%</td></tr>`;
    })
    .join('');

  return `<html><body style="font-family: sans-serif; padding: 24px;">
    <h1>AppX &mdash; Laporan Bulanan</h1>
    <h2>${periodLabel}</h2>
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
  const html = buildReportHtml(data, periodLabel, categoryById);
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri);
}
