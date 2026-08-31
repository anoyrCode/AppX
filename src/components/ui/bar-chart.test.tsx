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

  it('does not crash when the selected column no longer exists after data shrinks', async () => {
    // Statistics reuses one BarChart instance across period tabs (Week/Month/
    // Year), so `selected` survives a data swap. Week always has 7 bars;
    // most months have only 4-5. Selecting the last bar in Week, then
    // switching to Month, used to index straight off the end of the new
    // shorter array.
    const weekData = [
      { label: 'Sen', value: 10000 },
      { label: 'Sel', value: 20000 },
      { label: 'Rab', value: 30000 },
      { label: 'Kam', value: 40000 },
      { label: 'Jum', value: 50000 },
      { label: 'Sab', value: 60000 },
      { label: 'Min', value: 70000 },
    ];
    const monthData = [
      { label: 'W1', value: 100000 },
      { label: 'W2', value: 200000 },
      { label: 'W3', value: 150000 },
      { label: 'W4', value: 90000 },
    ];

    const { getByTestId, rerender } = await render(
      <BarChart testID="chart" data={weekData} formatValue={(value) => `Rp ${value}`} />
    );
    await fireEvent.press(getByTestId('chart-column-6'));
    expect(getByTestId('chart-column-6')).toBeTruthy();

    await expect(
      rerender(<BarChart testID="chart" data={monthData} formatValue={(value) => `Rp ${value}`} />)
    ).resolves.not.toThrow();
  });
});
