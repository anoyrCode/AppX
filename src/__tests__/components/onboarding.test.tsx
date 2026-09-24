import { fireEvent, render } from '@testing-library/react-native';
import { Onboarding, ONBOARDING_SLIDES } from '@/components/onboarding';

describe('Onboarding', () => {
  it('opens on the first slide', async () => {
    const { getByText } = await render(<Onboarding onDone={jest.fn()} />);

    expect(getByText(ONBOARDING_SLIDES[0].title)).toBeTruthy();
  });

  it('opens with the privacy message, since that is what people are trusting the app with', async () => {
    const { getByText } = await render(<Onboarding onDone={jest.fn()} />);

    expect(getByText('Datamu hanya ada di HP-mu')).toBeTruthy();
  });

  it('points at the backup switch, because on-device storage does not survive an uninstall', () => {
    // The honest other half of "only on your phone": with no cloud, deleting
    // the app deletes the data unless a backup exists. Say so up front, and
    // name the row as it is labelled in Settings.
    expect(ONBOARDING_SLIDES[0].body).toContain('Backup Otomatis');
  });

  it('never promises absolute safety', () => {
    // A guarantee this app cannot keep: an unlocked phone can open it, and an
    // uninstall erases the data. Claim what is true (where the data lives and
    // that it is encrypted), not "guaranteed".
    for (const slide of ONBOARDING_SLIDES) {
      expect(`${slide.title} ${slide.body}`).not.toMatch(/dijamin|jaminan|100\s*%|pasti aman/i);
    }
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

  it('keeps the skip action visible through the last slide, matching the mockup', async () => {
    // Every one of the mockup's slides pairs "Lewati" with the primary
    // button, including the final one — pressing either just finishes.
    const { getByTestId } = await render(<Onboarding onDone={jest.fn()} />);

    for (let index = 0; index < ONBOARDING_SLIDES.length - 1; index++) {
      await fireEvent.press(getByTestId('onboarding-next'));
    }

    expect(getByTestId('onboarding-skip')).toBeTruthy();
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

  it('gives each slide an illustration composition rather than a bare icon', async () => {
    const { getByTestId } = await render(<Onboarding onDone={jest.fn()} />);

    expect(getByTestId('onboarding-illustration')).toBeTruthy();
  });

  it('puts the dot indicator at the top, matching the mockup, not inside a hero panel', async () => {
    const { getByTestId } = await render(<Onboarding onDone={jest.fn()} />);

    expect(getByTestId('onboarding-top-bar')).toBeTruthy();
    expect(getByTestId('onboarding-dot-0')).toBeTruthy();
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
