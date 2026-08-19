import { fireEvent, render } from '@testing-library/react-native';
import { EmptyState } from './empty-state';

describe('EmptyState', () => {
  it('renders the title and body', async () => {
    const { getByText } = await render(
      <EmptyState icon="wallet-outline" title="Belum ada wallet" body="Tambahkan sumber dana." />
    );

    expect(getByText('Belum ada wallet')).toBeTruthy();
    expect(getByText('Tambahkan sumber dana.')).toBeTruthy();
  });

  it('renders no action button when none is given', async () => {
    const { queryByTestId } = await render(
      <EmptyState icon="wallet-outline" title="Kosong" body="Belum ada isinya." />
    );

    expect(queryByTestId('empty-state-action')).toBeNull();
  });

  it('calls the action when its button is pressed', async () => {
    const onAction = jest.fn();
    const { getByTestId } = await render(
      <EmptyState
        icon="wallet-outline"
        title="Kosong"
        body="Belum ada isinya."
        actionLabel="Tambah"
        onAction={onAction}
      />
    );

    await fireEvent.press(getByTestId('empty-state-action'));

    expect(onAction).toHaveBeenCalled();
  });
});
