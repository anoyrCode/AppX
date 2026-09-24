import { useEffect } from 'react';

import { applyScreenPrivacy } from './screenPrivacy';

/**
 * Keeps the window's secure flag in step with the "hide contents" setting.
 * `null` means the setting has not been read yet, so nothing is touched.
 */
export function useScreenPrivacy(enabled: boolean | null): void {
  useEffect(() => {
    if (enabled === null) {
      return;
    }
    void applyScreenPrivacy(enabled);
  }, [enabled]);
}
