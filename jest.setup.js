// Official mock from react-native-safe-area-context — provides a working
// SafeAreaProvider and useSafeAreaInsets()/useSafeAreaFrame() with sane
// defaults, so components that call these hooks (e.g. useTabBarHeight) don't
// need to be wrapped in a real provider for every test.
//
// The mock file only has a default export; spreading it here is what turns
// its properties into this module's own named exports, matching how
// `import { useSafeAreaInsets } from 'react-native-safe-area-context'` is
// actually used throughout the app.
jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context/jest/mock').default,
}));

// Reanimated's real entry point pulls in react-native-worklets, which throws
// while installing native unpackers under Jest. Its own mock.js cannot stand in
// for it either — that file re-imports values from the real entry point and so
// hits the same crash. See src/__mocks__/reanimated-mock.js for the hand-written
// replacement and what it covers.
jest.mock('react-native-reanimated', () => require('./src/__mocks__/reanimated-mock'));

// Only reached from the splash overlay; the real module is a worklets binding
// that is unavailable in the test environment.
jest.mock('react-native-worklets', () => ({
  scheduleOnRN: (fn, ...args) => fn(...args),
  scheduleOnUI: (fn, ...args) => fn(...args),
}));
