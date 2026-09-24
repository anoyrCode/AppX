import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { PinCreate } from './PinCreate';

type Queries = ReturnType<typeof render> extends Promise<infer R> ? R : never;

async function type({ getByTestId }: Queries, digits: string) {
  for (const digit of digits) {
    await fireEvent.press(getByTestId(`pin-key-${digit}`));
  }
}

describe('PinCreate', () => {
  it('asks for the PIN, then asks for it again', async () => {
    const queries = await render(<PinCreate onCreated={jest.fn()} />);
    expect(queries.getByText('Buat PIN')).toBeTruthy();

    await type(queries, '123456');

    expect(queries.getByText('Ulangi PIN')).toBeTruthy();
  });

  it('hands over the PIN once the second entry matches', async () => {
    const onCreated = jest.fn();
    const queries = await render(<PinCreate onCreated={onCreated} />);

    await type(queries, '123456');
    await type(queries, '123456');

    await waitFor(() => expect(onCreated).toHaveBeenCalledWith('123456'));
  });

  it('starts over, with a message, when the two entries differ', async () => {
    const onCreated = jest.fn();
    const queries = await render(<PinCreate onCreated={onCreated} />);

    await type(queries, '123456');
    await type(queries, '654321');

    expect(queries.getByText(/PIN tidak sama/)).toBeTruthy();
    expect(queries.getByText('Buat PIN')).toBeTruthy();
    expect(onCreated).not.toHaveBeenCalled();
  });

  it('uses a custom title for the first step', async () => {
    const { getByText } = await render(<PinCreate title="Buat PIN baru" onCreated={jest.fn()} />);

    expect(getByText('Buat PIN baru')).toBeTruthy();
  });

  it('starts over, with a message, when saving fails', async () => {
    const onCreated = jest.fn(() => Promise.reject(new Error('disk full')));
    const queries = await render(<PinCreate onCreated={onCreated} />);

    await type(queries, '123456');
    await type(queries, '123456');

    await waitFor(() => expect(queries.getByText(/PIN gagal disimpan/)).toBeTruthy());
    expect(queries.getByText('Buat PIN')).toBeTruthy();
  });
});
