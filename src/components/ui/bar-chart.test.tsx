import { render } from '@testing-library/react-native';
import { BarChart } from './bar-chart';

describe('BarChart', () => {
  it('renders one bar per data point with its label', async () => {
    const { getByText, getByTestId } = await render(
      <BarChart
        testID="chart"
        data={[
          { label: 'W1', value: 10 },
          { label: 'W2', value: 20 },
        ]}
      />
    );

    expect(getByText('W1')).toBeTruthy();
    expect(getByText('W2')).toBeTruthy();
    expect(getByTestId('chart-bar-0')).toBeTruthy();
    expect(getByTestId('chart-bar-1')).toBeTruthy();
  });

  it('scales the tallest bar to 100% and others proportionally', async () => {
    const { getByTestId } = await render(
      <BarChart
        testID="chart"
        data={[
          { label: 'a', value: 5 },
          { label: 'b', value: 10 },
        ]}
      />
    );

    expect(getByTestId('chart-bar-1').props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ height: '100%' })])
    );
    expect(getByTestId('chart-bar-0').props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ height: '50%' })])
    );
  });

  it('renders zero-height bars without dividing by zero when every value is zero', async () => {
    const { getByTestId } = await render(<BarChart testID="chart" data={[{ label: 'a', value: 0 }]} />);

    expect(getByTestId('chart-bar-0').props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ height: '0%' })])
    );
  });
});
