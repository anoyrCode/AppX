import { fireEvent, render } from '@testing-library/react-native';
import { Onboarding, ONBOARDING_SLIDES } from '@/components/onboarding';

describe('Onboarding', () => {
  it('opens on the first slide', async () => {
    const { getByText } = await render(<Onboarding onDone={jest.fn()} />);

    expect(getByText(ONBOARDING_SLIDES[0].title)).toBeTruthy();
  });

  it('labels the last slide as coming soon so nothing reads as already available', () => {
    const last = ONBOARDING_SLIDES[ONBOARDING_SLIDES.length - 1];

    expect(last.comingSoon).toBe(true);
    // Every other slide must describe something that actually ships today.
    expect(ONBOARDING_SLIDES.slice(0, -1).every((slide) => !slide.comingSoon)).toBe(true);
  });

  it('advances to the next slide', async () => {
    const { getByTestId, getByText } = await render(<Onboarding onDone={jest.fn()} />);

    await fireEvent.press(getByTestId('onboarding-next'));

    expect(getByText(ONBOARDING_SLIDES[1].title)).toBeTruthy();
  });

  it('finishes when the last slide is confirmed', async () => {
    const onDone = jest.fn();
    const { getByTestId } = await render(<Onboarding onDone={onDone} />);

    for (let index = 0; index < ONBOARDING_SLIDES.length - 1; index++) {
      await fireEvent.press(getByTestId('onboarding-next'));
    }
    await fireEvent.press(getByTestId('onboarding-next'));

    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('finishes immediately when skipped', async () => {
    const onDone = jest.fn();
    const { getByTestId } = await render(<Onboarding onDone={onDone} />);

    await fireEvent.press(getByTestId('onboarding-skip'));

    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('hides the skip action on the last slide, where the primary action already finishes', async () => {
    const { getByTestId, queryByTestId } = await render(<Onboarding onDone={jest.fn()} />);

    for (let index = 0; index < ONBOARDING_SLIDES.length - 1; index++) {
      await fireEvent.press(getByTestId('onboarding-next'));
    }

    expect(queryByTestId('onboarding-skip')).toBeNull();
  });

  it('can step back to the previous slide', async () => {
    const { getByTestId, getByText } = await render(<Onboarding onDone={jest.fn()} />);
    await fireEvent.press(getByTestId('onboarding-next'));

    await fireEvent.press(getByTestId('onboarding-back'));

    expect(getByText(ONBOARDING_SLIDES[0].title)).toBeTruthy();
  });

  it('has no back action on the first slide', async () => {
    const { queryByTestId } = await render(<Onboarding onDone={jest.fn()} />);

    expect(queryByTestId('onboarding-back')).toBeNull();
  });

  it('fills the top of the screen with a hero panel rather than leaving it blank', async () => {
    // The slides carried a small icon adrift in the middle of an otherwise
    // empty screen. The panel gives the artwork somewhere to live and the
    // layout a top half worth looking at.
    const { getByTestId } = await render(<Onboarding onDone={jest.fn()} />);

    expect(getByTestId('onboarding-hero')).toBeTruthy();
  });

  it('keeps one dot per slide, marking the current one', async () => {
    const { getByTestId } = await render(<Onboarding onDone={jest.fn()} />);

    expect(getByTestId('onboarding-dot-0').props.accessibilityState.selected).toBe(true);
    expect(getByTestId('onboarding-dot-1').props.accessibilityState.selected).toBe(false);

    await fireEvent.press(getByTestId('onboarding-next'));

    expect(getByTestId('onboarding-dot-0').props.accessibilityState.selected).toBe(false);
    expect(getByTestId('onboarding-dot-1').props.accessibilityState.selected).toBe(true);
  });
});
