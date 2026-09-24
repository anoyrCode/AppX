import fs from 'fs';
import path from 'path';

const appJson = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', '..', '..', 'app.json'), 'utf8')
) as { expo: { android?: { blockedPermissions?: string[] } } };

describe('app.json Android permissions', () => {
  const blocked = appJson.expo.android?.blockedPermissions ?? [];

  // expo-screen-capture ships these in its own manifest, but only the screenshot
  // *listener* needs them and AppX only ever blocks capture. Photo-library access
  // in particular makes Play Store ask for a justification form, and a finance
  // app has no business holding it.
  it.each(['android.permission.READ_MEDIA_IMAGES', 'android.permission.DETECT_SCREEN_CAPTURE'])(
    'blocks %s',
    (permission) => {
      expect(blocked).toContain(permission);
    }
  );
});
