import AppTabs from '@/components/app-tabs';
import { Onboarding } from '@/components/onboarding';
import { useAutoBackup } from '@/features/settings/useAutoBackup';
import { useOnboardingGate } from '@/features/settings/useOnboardingGate';

/**
 * Chooses between the onboarding slides and the app itself.
 *
 * Onboarding is rendered *instead of* the tab navigator rather than as a
 * route inside it — a route would sit within <Tabs>, leaving the tab bar
 * visible underneath the slides.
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

  if (loading) {
    // The native splash is still up at this point; rendering anything here
    // would flash behind it.
    return null;
  }

  if (!completed) {
    return <Onboarding onDone={complete} />;
  }

  return <AppTabs />;
}
