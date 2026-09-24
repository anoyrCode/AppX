import { useEffect } from 'react';
import { View } from 'react-native';

import AppTabs from '@/components/app-tabs';
import { LockScreen } from '@/components/lock/LockScreen';
import { Onboarding } from '@/components/onboarding';
import { useAppLock } from '@/features/security/useAppLock';
import { useScreenPrivacy } from '@/features/security/useScreenPrivacy';
import { useSecuritySettings } from '@/features/security/useSecuritySettings';
import { pruneStaleExports } from '@/features/settings/exportCache';
import { useAutoBackup } from '@/features/settings/useAutoBackup';
import { useOnboardingGate } from '@/features/settings/useOnboardingGate';

/**
 * Chooses between the onboarding slides, the PIN screen, and the app itself.
 *
 * Onboarding is rendered *instead of* the tab navigator rather than as a route
 * inside it — a route would sit within <Tabs>, leaving the tab bar visible
 * underneath the slides. The lock follows the same rule at launch: until the PIN
 * is right the app is not mounted at all, so there is nothing behind it to flash.
 * Coming back from the background, though, the app is still alive, and is covered
 * rather than torn down so that what the user was typing survives.
 *
 * Split out of the root layout so this decision can be tested without
 * standing up the real database and provider stack.
 */
export function AppShell() {
  const { loading, completed, complete } = useOnboardingGate();
  // Gated on completion rather than mounted alongside the slides: a fresh
  // install has nothing worth backing up, and this sits above the navigator so
  // it is the one place that both knows and outlives every screen.
  useAutoBackup(completed);

  // Exports are plaintext copies of the user's data, left in the cache after
  // sharing. Clear out whatever an earlier session left behind rather than
  // waiting for the next export to do it.
  useEffect(() => {
    pruneStaleExports();
  }, []);

  const securitySettings = useSecuritySettings();
  useScreenPrivacy(securitySettings ? securitySettings.screenPrivacyEnabled : null);
  // A fresh install has no PIN, so the lock only comes into play once onboarding is done.
  const lock = useAppLock(securitySettings, completed);

  if (loading || lock.checking) {
    // The native splash is still up at this point; rendering anything here
    // would flash behind it.
    return null;
  }

  if (!completed) {
    return <Onboarding onDone={complete} />;
  }

  if (lock.mustGate) {
    return <LockScreen onUnlocked={lock.unlock} />;
  }

  return (
    <View style={{ flex: 1 }}>
      <View
        testID="app-content"
        style={{ flex: 1 }}
        importantForAccessibility={lock.overlay ? 'no-hide-descendants' : 'auto'}
        accessibilityElementsHidden={lock.overlay}>
        <AppTabs />
      </View>
      {lock.overlay && <LockScreen overlay onUnlocked={lock.unlock} />}
    </View>
  );
}
