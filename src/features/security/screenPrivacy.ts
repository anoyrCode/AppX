/** Both calls must use the same key, or the library will not lift the block. */
const CAPTURE_KEY = 'appx-screen-privacy';

/**
 * Turns the "hide contents" switch into the window flag behind it.
 *
 * On Android this is `FLAG_SECURE`, which is what blanks the preview in the
 * recent-apps list — and, unavoidably, also blocks screenshots and screen
 * recording. There is no supported way to keep one without the other.
 *
 * Never throws: the native module is missing from older builds, and a privacy
 * setting that cannot be applied must not take the app down.
 */
export async function applyScreenPrivacy(enabled: boolean): Promise<void> {
  try {
    // Required here rather than at the top of the file: a native module that is
    // missing from the build throws on import, and this is reached from the app
    // shell, so it would take every screen down with it.
    const ScreenCapture = require('expo-screen-capture') as typeof import('expo-screen-capture');
    if (enabled) {
      await ScreenCapture.preventScreenCaptureAsync(CAPTURE_KEY);
    } else {
      await ScreenCapture.allowScreenCaptureAsync(CAPTURE_KEY);
    }
  } catch (error) {
    console.error('applyScreenPrivacy: could not update the screen capture setting', error);
  }
}
