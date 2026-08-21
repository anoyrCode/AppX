import { render } from '@testing-library/react-native';
import { DonutChart } from './donut-chart';

// jest.mock factories can't close over an out-of-scope import binding (only
// identifiers whose name starts with "mock" survive babel-plugin-jest-hoist's
// hoist above the imports) — require() the real Text lazily inside the
// factory instead, the same workaround this codebase already uses for the
// expo-router useFocusEffect mock (see useReportData.test.ts).
jest.mock('react-native-gifted-charts', () => ({
  PieChart: (props: { data: unknown }) => {
    const { Text } = require('react-native');
    return <Text testID="mock-pie-chart">{JSON.stringify(props.data)}</Text>;
  },
}));

describe('DonutChart', () => {
  it('maps label/value/color into the shape PieChart expects', async () => {
    const { getByTestId } = await render(
      <DonutChart
        data={[
          { label: 'Food & Drink', value: 60, color: '#1F9D55' },
          { label: 'Transport', value: 40, color: '#E53935' },
        ]}
      />
    );

    const rendered = JSON.parse(getByTestId('mock-pie-chart').props.children);
    expect(rendered).toEqual([
      { value: 60, color: '#1F9D55', text: 'Food & Drink' },
      { value: 40, color: '#E53935', text: 'Transport' },
    ]);
  });

  it('renders with a testID on the container', async () => {
    const { getByTestId } = await render(
      <DonutChart testID="chart" data={[{ label: 'Food', value: 10, color: '#1F9D55' }]} />
    );

    expect(getByTestId('chart')).toBeTruthy();
  });
});
