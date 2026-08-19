import { render } from '@testing-library/react-native';
import { BudgetListItem } from './BudgetListItem';
import type { BudgetProgress } from '@/features/budget/calculateBudgetProgress';

const NBSP = String.fromCharCode(160);

function progress(overrides: Partial<BudgetProgress> = {}): BudgetProgress {
  return {
    budget: { id: 'b1', categoryId: 'c1', month: '2026-08', amount: 600000, createdAt: new Date() },
    spent: 300000,
    remaining: 300000,
    percentUsed: 50,
    status: 'safe',
    ...overrides,
  };
}

describe('BudgetListItem', () => {
  it('shows the category, limit, and percentage used', async () => {
    const { getByText } = await render(
      <BudgetListItem
        progress={progress()}
        categoryName="Food & Drink"
        categoryColor="#1F9D55"
        categoryIcon="restaurant"
      />
    );

    expect(getByText('Food & Drink')).toBeTruthy();
    expect(getByText(`Rp${NBSP}600.000`)).toBeTruthy();
    expect(getByText('50%')).toBeTruthy();
  });

  it('says how much is left while inside the limit', async () => {
    const { getByText } = await render(
      <BudgetListItem
        progress={progress()}
        categoryName="Food & Drink"
        categoryColor="#1F9D55"
        categoryIcon="restaurant"
      />
    );

    expect(getByText(`Sisa Rp${NBSP}300.000`)).toBeTruthy();
  });

  it('warns by how much the limit was passed when over budget', async () => {
    const { getByText } = await render(
      <BudgetListItem
        progress={progress({ spent: 700000, remaining: -100000, percentUsed: 117, status: 'over' })}
        categoryName="Food & Drink"
        categoryColor="#1F9D55"
        categoryIcon="restaurant"
      />
    );

    expect(getByText(`Lewat Rp${NBSP}100.000`)).toBeTruthy();
  });
});
