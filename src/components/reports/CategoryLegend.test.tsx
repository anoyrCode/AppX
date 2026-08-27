import { render } from '@testing-library/react-native';
import { CategoryLegend } from './CategoryLegend';

const entries = [
  { name: 'Shopping', color: '#2563EB', amount: 10000, percent: 60 },
  { name: 'Transport', color: '#F59E0B', amount: 6600, percent: 40 },
];

describe('CategoryLegend', () => {
  it('names each category with its share', async () => {
    const { getByText } = await render(<CategoryLegend entries={entries} />);

    expect(getByText('Shopping')).toBeTruthy();
    expect(getByText('60%')).toBeTruthy();
    expect(getByText('Transport')).toBeTruthy();
    expect(getByText('40%')).toBeTruthy();
  });

  it('carries each category’s own colour on its marker', async () => {
    const { getByTestId } = await render(<CategoryLegend entries={entries} />);

    expect(getByTestId('legend-dot-0').props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ backgroundColor: '#2563EB' })])
    );
    expect(getByTestId('legend-dot-1').props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ backgroundColor: '#F59E0B' })])
    );
  });

  it('shows the amount behind each share', async () => {
    const { getByText } = await render(<CategoryLegend entries={entries} />);

    expect(getByText('Rp 10.000')).toBeTruthy();
  });

  it('renders nothing when there is nothing to list', async () => {
    const { queryByTestId } = await render(<CategoryLegend entries={[]} />);

    expect(queryByTestId('legend-dot-0')).toBeNull();
  });
});
