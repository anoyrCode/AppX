/**
 * Hand-written stand-in for react-native-reanimated under Jest.
 *
 * Reanimated ships its own mock, but in this version `mock.js` re-imports
 * values from the library's real entry point, which loads react-native-worklets
 * and throws while installing native unpackers — so the official mock cannot be
 * used here. This covers exactly the API surface the app touches, resolving
 * animated values immediately: components render and can be asserted on for
 * behaviour, which is what the tests care about. The animation itself only
 * exists on a device.
 *
 * If a component starts using an API that is missing here, its test fails with
 * a clear "not a function" rather than anything subtle — add it then.
 */
const React = require('react');
const { View, Text, Image, ScrollView, FlatList } = require('react-native');

/** Props that only mean something to Reanimated; a plain View would warn on them. */
const ANIMATION_PROPS = ['entering', 'exiting', 'layout', 'sharedTransitionTag'];

function stripAnimationProps(props) {
  const cleaned = { ...props };
  for (const prop of ANIMATION_PROPS) {
    delete cleaned[prop];
  }
  return cleaned;
}

function createAnimatedComponent(Component) {
  const Wrapped = React.forwardRef((props, ref) =>
    React.createElement(Component, { ...stripAnimationProps(props), ref })
  );
  Wrapped.displayName = `Animated(${Component.displayName || Component.name || 'Component'})`;
  return Wrapped;
}

/** Chainable no-op matching Keyframe/FadeIn's builder API. */
function chainable(extra = {}) {
  const self = {
    duration: () => self,
    delay: () => self,
    springify: () => self,
    withCallback: () => self,
    withInitialValues: () => self,
    ...extra,
  };
  return self;
}

class Keyframe {
  constructor(definitions) {
    this.definitions = definitions;
  }
  duration() {
    return this;
  }
  delay() {
    return this;
  }
  withCallback() {
    return this;
  }
}

const easingFn = () => (t) => t;
const Easing = {
  linear: easingFn(),
  ease: easingFn(),
  quad: easingFn(),
  cubic: easingFn(),
  elastic: easingFn,
  bezier: () => ({ factory: easingFn }),
  in: easingFn,
  out: easingFn,
  inOut: easingFn,
};

const Animated = {
  View: createAnimatedComponent(View),
  Text: createAnimatedComponent(Text),
  Image: createAnimatedComponent(Image),
  ScrollView: createAnimatedComponent(ScrollView),
  FlatList: createAnimatedComponent(FlatList),
  createAnimatedComponent,
};

module.exports = {
  __esModule: true,
  default: Animated,
  ...Animated,

  useSharedValue: (initial) => ({ value: initial }),
  // The real hook re-runs the worklet whenever a shared value changes; here it
  // simply resolves once, which is enough to produce a valid style object.
  useAnimatedStyle: (factory) => factory(),
  // Animated SVG props (dash lengths and the like) resolve to their final
  // values, so a chart can be asserted on for the shape it settles into.
  useAnimatedProps: (factory) => factory(),
  useDerivedValue: (factory) => ({ value: factory() }),
  useAnimatedRef: () => ({ current: null }),
  useAnimatedReaction: () => undefined,
  runOnJS: (fn) => fn,
  runOnUI: (fn) => fn,

  withSpring: (toValue) => toValue,
  withTiming: (toValue) => toValue,
  withDelay: (_delay, animation) => animation,
  withSequence: (...animations) => animations[animations.length - 1],
  withRepeat: (animation) => animation,
  cancelAnimation: () => undefined,

  Easing,
  Keyframe,
  FadeIn: chainable(),
  FadeOut: chainable(),
  SlideInDown: chainable(),
  SlideOutDown: chainable(),
  LinearTransition: chainable(),
  Extrapolation: { CLAMP: 'clamp', EXTEND: 'extend', IDENTITY: 'identity' },
  interpolate: (value) => value,
  interpolateColor: (_value, _input, output) => output[0],
};
