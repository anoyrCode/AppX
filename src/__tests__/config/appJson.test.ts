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

  // The opposite mistake, made once already: on Android 14+ the module registers
  // a screen-capture callback the moment it is first loaded (its OnCreate), and
  // Android refuses that without this permission — "Permission Denial:
  // RegisterScreenCaptureObserver ... requires android.permission.DETECT_SCREEN_CAPTURE".
  // The first `require` of the module threw, and with the setting off that happens
  // on every launch. It was blocked on the strength of the manifest alone, without
  // reading what the code does with it. It is a normal, install-time permission:
  // no prompt, no Play declaration, and it grants no access to anything.
  it('does NOT block DETECT_SCREEN_CAPTURE, which the module needs just to load on Android 14+', () => {
    expect(blocked).not.toContain('android.permission.DETECT_SCREEN_CAPTURE');
  });
});
