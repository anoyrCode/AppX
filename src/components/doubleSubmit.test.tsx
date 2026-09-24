import type { ReactElement } from 'react';
import { fireEvent, render } from '@testing-library/react-native';

import { BillForm } from '@/components/bill/BillForm';
import { BudgetForm } from '@/components/budget/BudgetForm';
import { CategoryForm } from '@/components/category/CategoryForm';
import { GoalForm } from '@/components/goal/GoalForm';
import { TaskForm } from '@/components/task/TaskForm';
import { TransactionForm } from '@/components/transaction/TransactionForm';
import { WalletForm } from '@/components/wallet/WalletForm';

type Queries = ReturnType<typeof render> extends Promise<infer R> ? R : never;

interface FormCase {
  name: string;
  element: (onSubmit: jest.Mock) => ReactElement;
  fill: (queries: Queries) => Promise<void>;
  submitTestId: string;
}

// The saves behind these forms finish within a single tick, so "the first save
// is still running" never catches a second tap. The real gap is the moment
// after the first tap, while the screen is still animating away — the button
// is on screen and live, and a second tap would save the same thing again.
const FORMS: FormCase[] = [
  {
    name: 'WalletForm',
    element: (onSubmit) => <WalletForm submitLabel="Simpan" onSubmit={onSubmit} />,
    fill: async ({ getByTestId }) => {
      await fireEvent.changeText(getByTestId('wallet-form-name'), 'Cash');
    },
    submitTestId: 'wallet-form-submit',
  },
  {
    name: 'CategoryForm',
    element: (onSubmit) => <CategoryForm submitLabel="Simpan" onSubmit={onSubmit} />,
    fill: async ({ getByTestId }) => {
      await fireEvent.changeText(getByTestId('category-form-name'), 'Kopi');
    },
    submitTestId: 'category-form-submit',
  },
  {
    name: 'GoalForm',
    element: (onSubmit) => <GoalForm submitLabel="Simpan" onSubmit={onSubmit} />,
    fill: async ({ getByTestId }) => {
      await fireEvent.changeText(getByTestId('goal-form-name'), 'Dana Darurat');
      await fireEvent.changeText(getByTestId('goal-form-amount'), '5000000');
    },
    submitTestId: 'goal-form-submit',
  },
  {
    name: 'BillForm',
    element: (onSubmit) => <BillForm submitLabel="Simpan" onSubmit={onSubmit} />,
    fill: async ({ getByTestId }) => {
      await fireEvent.changeText(getByTestId('bill-form-name'), 'Listrik');
      await fireEvent.changeText(getByTestId('bill-form-amount'), '350000');
    },
    submitTestId: 'bill-form-submit',
  },
  {
    name: 'TaskForm',
    element: (onSubmit) => <TaskForm submitLabel="Simpan" onSubmit={onSubmit} />,
    fill: async ({ getByTestId }) => {
      await fireEvent.changeText(getByTestId('task-form-title'), 'Bayar internet');
    },
    submitTestId: 'task-form-submit',
  },
  {
    name: 'BudgetForm',
    element: (onSubmit) => (
      <BudgetForm
        categories={[{ id: 'c1', label: 'Makan', color: '#1F9D55' }]}
        submitLabel="Simpan"
        onSubmit={onSubmit}
      />
    ),
    fill: async ({ getByTestId }) => {
      await fireEvent.press(getByTestId('budget-form-category-trigger'));
      await fireEvent.press(getByTestId('budget-form-category-option-c1'));
      await fireEvent.changeText(getByTestId('budget-form-amount'), '500000');
    },
    submitTestId: 'budget-form-submit',
  },
  {
    name: 'TransactionForm',
    element: (onSubmit) => (
      <TransactionForm
        wallets={[{ id: 'w1', label: 'Cash' }]}
        categories={[{ id: 'c1', label: 'Makan', color: '#1F9D55', type: 'expense' }]}
        submitLabel="Simpan"
        onSubmit={onSubmit}
      />
    ),
    fill: async ({ getByTestId }) => {
      await fireEvent.changeText(getByTestId('transaction-form-amount'), '25000');
      await fireEvent.press(getByTestId('transaction-form-category-trigger'));
      await fireEvent.press(getByTestId('transaction-form-category-option-c1'));
      await fireEvent.press(getByTestId('transaction-form-wallet-trigger'));
      await fireEvent.press(getByTestId('transaction-form-wallet-option-w1'));
    },
    submitTestId: 'transaction-form-submit',
  },
];

describe('double-tapping a form’s save button', () => {
  it.each(FORMS)('$name saves once, not twice', async ({ element, fill, submitTestId }) => {
    const onSubmit = jest.fn();
    const queries = await render(element(onSubmit));
    await fill(queries);

    await fireEvent.press(queries.getByTestId(submitTestId));
    await fireEvent.press(queries.getByTestId(submitTestId));

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it.each(FORMS)(
    '$name lets a corrected tap through after an invalid first tap',
    async ({ element, fill, submitTestId }) => {
      // The guard must only start once a submit is actually going ahead: an
      // invalid tap that used up the cooldown would make the user's corrected
      // second tap do nothing.
      const onSubmit = jest.fn();
      const queries = await render(element(onSubmit));

      await fireEvent.press(queries.getByTestId(submitTestId));
      expect(onSubmit).not.toHaveBeenCalled();

      await fill(queries);
      await fireEvent.press(queries.getByTestId(submitTestId));

      expect(onSubmit).toHaveBeenCalledTimes(1);
    }
  );
});
