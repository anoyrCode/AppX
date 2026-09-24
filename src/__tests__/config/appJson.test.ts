import fs from 'fs';
import path from 'path';

const appJson = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', '..', '..', 'app.json'), 'utf8')
) as { expo: { android?: { blockedPermissions?: string[] } } };

describe('app.json Android permissions', () => {
  const blocked = appJson.expo.android?.blockedPermissions ?? [];

  // expo-screen-capture declares this for its screenshot *listener*, which AppX
  // never uses, and photo-library access would make Play Store ask for a
  // justification form. Its code only checks the permission inside the listener
  // (it logs and returns on Android 13 and below), so blocking is safe.
  it('blocks READ_MEDIA_IMAGES, which only the screenshot listener needs', () => {
    expect(blocked).toContain('android.permission.READ_MEDIA_IMAGES');
  });

  // The opposite mistake, made once already, and it bricked the app on-device:
  // expo-modules-core posts MODULE_CREATE to *every* installed module when the app
  // starts (ModuleRegistry.postOnCreate, from NativeModulesProxy.getConstants), so
  // on Android 14+ this module's OnCreate calls registerScreenCaptureCallback on
  // every launch whether or not JS ever touches it. Android refuses that without
  // this permission — "Permission Denial: RegisterScreenCaptureObserver ... requires
  // android.permission.DETECT_SCREEN_CAPTURE" — and the app never started. No JS-side
  // change can avoid it; only the manifest. It had been blocked on the strength of the
  // manifest alone, without reading what the module's code does with it. It is a
  // normal, install-time permission: no prompt, no Play declaration, no access to anything.
  it('does NOT block DETECT_SCREEN_CAPTURE, which the module needs at every app start on Android 14+', () => {
    expect(blocked).not.toContain('android.permission.DETECT_SCREEN_CAPTURE');
  });
});
