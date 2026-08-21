import fs from 'fs';
import path from 'path';

const APP_DIR = path.join(__dirname, '..', '..', 'app');

function routeDirectories(dir: string, found: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const full = path.join(dir, entry.name);
    found.push(full);
    routeDirectories(full, found);
  }
  return found;
}

describe('app route structure', () => {
  // Regression test: Expo Router only treats a nested folder as ONE route it
  // can hide (`<Tabs.Screen name="tasks" options={{ href: null }} />`) when the
  // folder has its own `_layout.tsx`. Without one, the router flattens the
  // folder and registers every file inside it — `tasks/index`, `tasks/new`,
  // `tasks/[id]` — as separate sibling routes of the Tabs navigator. The
  // `href: null` entry then matches nothing and each file shows up as its own
  // tab in the tab bar (this shipped in Tahap 10: `tasks/` was the only route
  // folder missing a `_layout.tsx`, and three stray tabs appeared on-device).
  it('gives every nested route folder its own _layout.tsx', () => {
    const missing = routeDirectories(APP_DIR)
      .filter((dir) => !fs.existsSync(path.join(dir, '_layout.tsx')))
      .map((dir) => path.relative(APP_DIR, dir).replace(/\\/g, '/'));

    expect(missing).toEqual([]);
  });
});
