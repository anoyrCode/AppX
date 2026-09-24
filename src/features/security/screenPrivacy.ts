/** Both calls must use the same key, or the library will not lift the block. */
const CAPTURE_KEY = 'appx-screen-privacy';

/**
 * Whether this process has blocked capture and not yet lifted it. The window
 * flag lives on the activity, so it starts clear on every launch.
 */
let blocking = false;

/**
 * Turns the "hide contents" switch into the window flag behind it.
 *
 * On Android this is `FLAG_SECURE`, which is what blanks the preview in the
 * recent-apps list — and, unavoidably, also blocks screenshots and screen
 * recording. There is no supported way to keep one without the other.
 *
 * The native module is only touched once the setting has actually been turned
 * on. This is called on every launch, with the setting off for nearly everyone,
 * and there is nothing to lift when nothing was blocked — so nothing is loaded.
 * That matters: expo-screen-capture registers a screen-capture callback the
 * moment it is first used on Android 14+, which throws where its permission is
 * missing. A user who never enables this must not depend on that working.
 *
 * Never throws: the native module is missing from older builds, and a privacy
 * setting that cannot be applied must not take the app down.
 */
export async function applyScreenPrivacy(enabled: boolean): Promise<void> {
  if (!enabled && !blocking) {
    return;
  }

  try {
    // Required here rather than at the top of the file: a native module that is
    // missing from the build throws on import, and this is reached from the app
    // shell, so it would take every screen down with it.
    const ScreenCapture = require('expo-screen-capture') as typeof import('expo-screen-capture');
    if (enabled) {
      await ScreenCapture.preventScreenCaptureAsync(CAPTURE_KEY);
      blocking = true;
    } else {
      await ScreenCapture.allowScreenCaptureAsync(CAPTURE_KEY);
      blocking = false;
    }
  } catch (error) {
    console.error('applyScreenPrivacy: could not update the screen capture setting', error);
  }
}
