import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export interface SegmentedControlOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedControlProps<T extends string> {
  options: SegmentedControlOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/** Pill switch for mutually exclusive views, e.g. Expense vs Income. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const theme = useTheme();
  const [trackWidth, setTrackWidth] = useState(0);

  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value)
  );
  const segmentWidth = trackWidth > 0 ? trackWidth / options.length : 0;

  // A single highlight slides between segments rather than the colour jumping
  // from one pill to the next — the movement is what shows the two options are
  // one control with a position, not two separate buttons.
  const thumbStyle = useAnimatedStyle(() => ({
    width: segmentWidth,
    transform: [
      { translateX: withSpring(selectedIndex * segmentWidth, { damping: 20, stiffness: 220 }) },
    ],
  }));

  const handleLayout = (event: LayoutChangeEvent) => {
    // The thumb lives inside the container's padding, so the travel area is
    // the measured width minus that padding on both sides.
    setTrackWidth(event.nativeEvent.layout.width - Spacing.half * 2);
  };

  return (
    <View
      onLayout={handleLayout}
      style={[styles.container, { backgroundColor: theme.surfaceMuted }]}>
      {trackWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[styles.thumb, { backgroundColor: theme.primary }, thumbStyle]}
        />
      )}

      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            testID={`segment-${option.value}`}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={styles.segment}>
            <Text style={[styles.label, { color: selected ? '#FFFFFF' : theme.textSecondary }]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: Radius.pill,
    padding: Spacing.half,
  },
  thumb: {
    position: 'absolute',
    top: Spacing.half,
    left: Spacing.half,
    bottom: Spacing.half,
    borderRadius: Radius.pill,
  },
  segment: {
    flex: 1,
    paddingVertical: Spacing.two,
    borderRadius: Radius.pill,
    alignItems: 'center',
  },
  label: { fontSize: 14, fontWeight: '600' },
});
