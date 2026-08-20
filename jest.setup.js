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
