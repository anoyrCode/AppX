import { render } from '@testing-library/react-native';
import { StatTile } from './stat-tile';

describe('StatTile', () => {
  it('renders the label and value', async () => {
    const { getByText } = await render(<StatTile label="Pemasukan" value="Rp 500.000" />);

    expect(getByText('Pemasukan')).toBeTruthy();
    expect(getByText('Rp 500.000')).toBeTruthy();
  });

  it('renders an optional caption', async () => {
    const { getByText } = await render(
      <StatTile label="Pengeluaran" value="Rp 125.000" caption="15% lebih hemat" />
    );

    expect(getByText('15% lebih hemat')).toBeTruthy();
  });
});
