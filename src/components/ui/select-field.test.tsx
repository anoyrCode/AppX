import { fireEvent, render } from '@testing-library/react-native';
import { SelectField } from './select-field';

const options = [
  { value: 'c1', label: 'Food & Drink' },
  { value: 'c2', label: 'Transport' },
];

describe('SelectField', () => {
  it('shows the placeholder when nothing is selected', async () => {
    const { getByText } = await render(
      <SelectField
        testID="category"
        label="Kategori"
        placeholder="Pilih kategori"
        options={options}
        value={null}
        onChange={jest.fn()}
      />
    );

    expect(getByText('Pilih kategori')).toBeTruthy();
  });

  it('shows the selected option label', async () => {
    const { getByText } = await render(
      <SelectField
        testID="category"
        label="Kategori"
        placeholder="Pilih kategori"
        options={options}
        value="c2"
        onChange={jest.fn()}
      />
    );

    expect(getByText('Transport')).toBeTruthy();
  });

  it('opens the list and reports the picked option', async () => {
    const onChange = jest.fn();
    const { getByTestId } = await render(
      <SelectField
        testID="category"
        label="Kategori"
        placeholder="Pilih kategori"
        options={options}
        value={null}
        onChange={onChange}
      />
    );

    await fireEvent.press(getByTestId('category-trigger'));
    await fireEvent.press(getByTestId('category-option-c1'));

    expect(onChange).toHaveBeenCalledWith('c1');
  });
});
