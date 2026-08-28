// Onboarding is the first screen a fresh install renders, and the whole app
// sits behind it — a native module missing here would mean the app never
// opens. Stand in a build that lacks the gradient and check it still does.
jest.mock('expo-linear-gradient', () => {
  throw new Error("Cannot find native module 'ExpoLinearGradient'");
});

import { render } from '@testing-library/react-native';
import { Onboarding, ONBOARDING_SLIDES } from '@/components/onboarding';

describe('Onboarding without expo-linear-gradient', () => {
  it('still renders its first slide, falling back to a flat panel', async () => {
    const { getByText, getByTestId } = await render(<Onboarding onDone={jest.fn()} />);

    expect(getByTestId('onboarding-hero')).toBeTruthy();
    expect(getByText(ONBOARDING_SLIDES[0].title)).toBeTruthy();
  });
});
