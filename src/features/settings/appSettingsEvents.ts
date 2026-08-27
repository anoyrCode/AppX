type Listener = () => void;

const listeners = new Set<Listener>();

/**
 * Notifies anything holding a cached copy of app_settings that the stored row
 * changed.
 *
 * ThemePreferenceProvider sits above the navigator and reads the theme once at
 * startup, so without this a preference change never reaches useTheme() — the
 * Settings toggle would flip to "Dark" while the app carried on rendering
 * light until the next launch. The same applies after a data import replaces
 * the settings row wholesale.
 *
 * Fired from the repository's update() (the single chokepoint for settings
 * writes) and from the import path, which writes the row directly.
 */
export function notifyAppSettingsChanged(): void {
  for (const listener of listeners) {
    listener();
  }
}

/** @returns an unsubscribe function. */
export function subscribeToAppSettings(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
