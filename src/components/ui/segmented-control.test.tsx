import { fireEvent, render } from '@testing-library/react-native';
import { SegmentedControl } from './segmented-control';

const options = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
];

describe('SegmentedControl', () => {
  it('renders every option label', async () => {
    const { getByText } = await render(
      <SegmentedControl options={options} value="expense" onChange={jest.fn()} />
    );

    expect(getByText('Expense')).toBeTruthy();
    expect(getByText('Income')).toBeTruthy();
  });

  it('calls onChange with the tapped option value', async () => {
    const onChange = jest.fn();
    const { getByTestId } = await render(
      <SegmentedControl options={options} value="expense" onChange={onChange} />
    );

    await fireEvent.press(getByTestId('segment-income'));

    expect(onChange).toHaveBeenCalledWith('income');
  });

  it('marks the active option as selected for accessibility', async () => {
    const { getByTestId } = await render(
      <SegmentedControl options={options} value="expense" onChange={jest.fn()} />
    );

    expect(getByTestId('segment-expense').props.accessibilityState.selected).toBe(true);
    expect(getByTestId('segment-income').props.accessibilityState.selected).toBe(false);
  });
});
