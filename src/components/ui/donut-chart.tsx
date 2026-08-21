import { View } from 'react-native';
import { PieChart } from 'react-native-gifted-charts';

import { useTheme } from '@/hooks/use-theme';

export interface DonutChartDatum {
  label: string;
  value: number;
  color: string;
}

export interface DonutChartProps {
  data: DonutChartDatum[];
  /** Outer radius in px. */
  radius?: number;
  testID?: string;
}

/** Expense-by-category donut, built on react-native-gifted-charts' PieChart in donut mode. */
export function DonutChart({ data, radius = 70, testID }: DonutChartProps) {
  const theme = useTheme();

  return (
    <View testID={testID}>
      <PieChart
        data={data.map((item) => ({ value: item.value, color: item.color, text: item.label }))}
        donut
        radius={radius}
        innerRadius={radius * 0.6}
        innerCircleColor={theme.surface}
      />
    </View>
  );
}
