import { fireEvent, render } from '@testing-library/react-native';
import { Text } from 'react-native';

import { PinPad } from './PinPad';

type Queries = ReturnType<typeof render> extends Promise<infer R> ? R : never;

async function type({ getByTestId }: Queries, digits: string) {
  for (const digit of digits) {
    await fireEvent.press(getByTestId(`pin-key-${digit}`));
  }
}

const filled = (queries: Queries, index: number) =>
  queries.getByTestId(`pin-dot-${index}`).props.accessibilityState.selected as boolean;

describe('PinPad', () => {
  it('shows the title, and the subtitle and error when given', async () => {
    const { getByText } = await render(
      <PinPad title="Masukkan PIN" subtitle="6 angka" error="PIN salah" onComplete={jest.fn()} />
    );

    expect(getByText('Masukkan PIN')).toBeTruthy();
    expect(getByText('6 angka')).toBeTruthy();
    expect(getByText('PIN salah')).toBeTruthy();
  });

  it('fills one dot per digit typed', async () => {
    const queries = await render(<PinPad title="PIN" onComplete={jest.fn()} />);

    await type(queries, '12');

    expect([0, 1, 2, 3, 4, 5].map((i) => filled(queries, i))).toEqual([
      true, true, false, false, false, false,
    ]);
  });

  it('hands over the whole PIN when the sixth digit lands, and clears the dots', async () => {
    const onComplete = jest.fn();
    const queries = await render(<PinPad title="PIN" onComplete={onComplete} />);

    await type(queries, '123456');

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith('123456');
    expect(filled(queries, 0)).toBe(false);
  });

  it('does not call back before the PIN is complete', async () => {
    const onComplete = jest.fn();
    const queries = await render(<PinPad title="PIN" onComplete={onComplete} />);

    await type(queries, '12345');

    expect(onComplete).not.toHaveBeenCalled();
  });

  it('erases the last digit', async () => {
    const queries = await render(<PinPad title="PIN" onComplete={jest.fn()} />);
    await type(queries, '123');

    await fireEvent.press(queries.getByTestId('pin-key-back'));

    expect([0, 1, 2].map((i) => filled(queries, i))).toEqual([true, true, false]);
  });

  it('erasing with nothing typed is harmless', async () => {
    const queries = await render(<PinPad title="PIN" onComplete={jest.fn()} />);

    await fireEvent.press(queries.getByTestId('pin-key-back'));

    expect(filled(queries, 0)).toBe(false);
  });

  it('ignores the keys while disabled', async () => {
    const onComplete = jest.fn();
    const queries = await render(<PinPad title="PIN" disabled onComplete={onComplete} />);

    await type(queries, '123456');

    expect(onComplete).not.toHaveBeenCalled();
    expect(filled(queries, 0)).toBe(false);
  });

  it('renders the footer beneath the keys', async () => {
    const { getByText } = await render(
      <PinPad title="PIN" onComplete={jest.fn()} footer={<Text>Lupa PIN?</Text>} />
    );

    expect(getByText('Lupa PIN?')).toBeTruthy();
  });

  it('labels every key for screen readers', async () => {
    const { getByLabelText } = await render(<PinPad title="PIN" onComplete={jest.fn()} />);

    expect(getByLabelText('Angka 7')).toBeTruthy();
    expect(getByLabelText('Hapus angka terakhir')).toBeTruthy();
  });
});
