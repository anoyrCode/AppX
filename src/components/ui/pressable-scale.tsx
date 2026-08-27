import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type PressableScaleProps = Omit<PressableProps, 'style'> & {
  /** How far to shrink while held. Subtle by design — this fires on every tap. */
  scaleTo?: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * A Pressable that dips and springs back when touched.
 *
 * Replaces the flat `pressed && { opacity: 0.7 }` that was repeated across
 * every list row and menu item: an instant opacity step gives no sense of the
 * surface reacting, which is most of why the app felt stiff. The spring here
 * is deliberately quick and shallow — this runs on every tap in the app, so
 * anything showier would wear out fast.
 */
export function PressableScale({
  scaleTo = 0.97,
  style,
  onPressIn,
  onPressOut,
  ...rest
}: PressableScaleProps) {
  const pressed = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: withSpring(pressed.value === 1 ? scaleTo : 1, { damping: 18, stiffness: 420 }) },
    ],
    opacity: withTiming(pressed.value === 1 ? 0.9 : 1, { duration: 120 }),
  }));

  return (
    <AnimatedPressable
      style={[style, animatedStyle]}
      onPressIn={(event) => {
        pressed.value = 1;
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        pressed.value = 0;
        onPressOut?.(event);
      }}
      {...rest}
    />
  );
}
