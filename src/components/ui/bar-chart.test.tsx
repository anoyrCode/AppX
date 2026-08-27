import { fireEvent, render } from '@testing-library/react-native';
import { BarChart } from './bar-chart';

const data = [
  { label: 'W1', value: 200000 },
  { label: 'W2', value: 500000 },
  { label: 'W3', value: 100000 },
];

describe('BarChart', () => {
  it('renders a bar and a label per datum', async () => {
    const { getByTestId, getByText } = await render(<BarChart testID="chart" data={data} />);

    expect(getByTestId('chart-bar-0')).toBeTruthy();
    expect(getByTestId('chart-bar-1')).toBeTruthy();
    expect(getByTestId('chart-bar-2')).toBeTruthy();
    expect(getByText('W1')).toBeTruthy();
  });

  it('scales bars against the tallest value', async () => {
    const { getByTestId } = await render(<BarChart testID="chart" data={data} />);

    expect(getByTestId('chart-bar-1').props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ height: '100%' })])
    );
    expect(getByTestId('chart-bar-0').props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ height: '40%' })])
    );
  });

  it('reveals a value when a bar is tapped, and hides it again on a second tap', async () => {
    const { getByTestId, getByText, queryByText } = await render(
      <BarChart testID="chart" data={data} formatValue={(value) => `Rp ${value}`} />
    );

    expect(queryByText('Rp 500000')).toBeNull();

    await fireEvent.press(getByTestId('chart-column-1'));
    expect(getByText('Rp 500000')).toBeTruthy();

    await fireEvent.press(getByTestId('chart-column-1'));
    expect(queryByText('Rp 500000')).toBeNull();
  });

  it('moves the readout when a different bar is tapped', async () => {
    const { getByTestId, getByText, queryByText } = await render(
      <BarChart testID="chart" data={data} formatValue={(value) => `Rp ${value}`} />
    );

    await fireEvent.press(getByTestId('chart-column-1'));
    await fireEvent.press(getByTestId('chart-column-2'));

    expect(getByText('Rp 100000')).toBeTruthy();
    expect(queryByText('Rp 500000')).toBeNull();
  });

  it('says so when every value is zero instead of drawing an empty frame', async () => {
    const { getByText, queryByTestId } = await render(
      <BarChart
        testID="chart"
        data={[
          { label: 'W1', value: 0 },
          { label: 'W2', value: 0 },
        ]}
        emptyLabel="Belum ada pengeluaran"
      />
    );

    expect(getByText('Belum ada pengeluaran')).toBeTruthy();
    expect(queryByTestId('chart-bar-0')).toBeNull();
  });

  it('renders nothing at all without data', async () => {
    const { queryByTestId } = await render(<BarChart testID="chart" data={[]} />);

    expect(queryByTestId('chart-bar-0')).toBeNull();
  });
});
