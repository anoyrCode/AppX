import { render } from '@testing-library/react-native';
import { processColor } from 'react-native';
import { DonutChart } from './donut-chart';

const data = [
  { label: 'Food & Drink', value: 500000, color: '#DC2626' },
  { label: 'Transport', value: 300000, color: '#2563EB' },
  { label: 'Shopping', value: 200000, color: '#F59E0B' },
];

describe('DonutChart', () => {
  it('draws one arc per category', async () => {
    const { getByTestId } = await render(<DonutChart testID="donut" data={data} />);

    expect(getByTestId('donut-arc-0')).toBeTruthy();
    expect(getByTestId('donut-arc-1')).toBeTruthy();
    expect(getByTestId('donut-arc-2')).toBeTruthy();
  });

  it('gives each arc its category colour', async () => {
    const { getByTestId } = await render(<DonutChart testID="donut" data={data} />);

    // react-native-svg parses colours into { type, payload }, where payload is
    // RN's own integer form — so compare against processColor, not the hex
    // string the caller passed in.
    expect(getByTestId('donut-arc-0').props.stroke.payload).toBe(processColor('#DC2626'));
    expect(getByTestId('donut-arc-1').props.stroke.payload).toBe(processColor('#2563EB'));
  });

  it('fills the hollow centre with the caller’s summary', async () => {
    const { getByText } = await render(
      <DonutChart data={data} centerLabel="Total" centerValue="Rp 1.000.000" />
    );

    expect(getByText('Total')).toBeTruthy();
    expect(getByText('Rp 1.000.000')).toBeTruthy();
  });

  it('renders nothing to chart when there is no data', async () => {
    const { queryByTestId } = await render(<DonutChart testID="donut" data={[]} />);

    expect(queryByTestId('donut-arc-0')).toBeNull();
  });

  it('skips entries with no value rather than drawing a zero-width arc', async () => {
    const { queryByTestId } = await render(
      <DonutChart
        testID="donut"
        data={[
          { label: 'Food', value: 100, color: '#DC2626' },
          { label: 'Kosong', value: 0, color: '#2563EB' },
        ]}
      />
    );

    expect(queryByTestId('donut-arc-0')).toBeTruthy();
    expect(queryByTestId('donut-arc-1')).toBeNull();
  });

  it('survives a single category filling the whole ring', async () => {
    const { getByTestId } = await render(
      <DonutChart testID="donut" data={[{ label: 'Food', value: 100, color: '#DC2626' }]} />
    );

    expect(getByTestId('donut-arc-0')).toBeTruthy();
  });
});
