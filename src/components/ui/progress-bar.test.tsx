import { render } from '@testing-library/react-native';
import { ProgressBar } from './progress-bar';

describe('ProgressBar', () => {
  it('exposes the percentage to accessibility tools', async () => {
    const { getByTestId } = await render(<ProgressBar testID="bar" percent={40} />);

    expect(getByTestId('bar').props.accessibilityValue).toEqual({ now: 40, min: 0, max: 100 });
  });

  it('clamps an overflowing percentage so the fill cannot exceed the track', async () => {
    const { getByTestId } = await render(<ProgressBar testID="bar" percent={140} />);

    expect(getByTestId('bar-fill').props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ width: '100%' })])
    );
  });

  it('clamps a negative percentage to zero', async () => {
    const { getByTestId } = await render(<ProgressBar testID="bar" percent={-20} />);

    expect(getByTestId('bar-fill').props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ width: '0%' })])
    );
  });

  it('uses an explicit colour in place of the tone when one is given', async () => {
    const { getByTestId } = await render(
      <ProgressBar testID="bar" percent={50} color="#F59E0B" />
    );

    expect(getByTestId('bar-fill').props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ backgroundColor: '#F59E0B' })])
    );
  });

  it('settles on the new percentage when it changes', async () => {
    // The fill animates rather than jumping; what matters here is that it ends
    // up at the right width, since the animation itself only runs on a device.
    const { getByTestId, rerender } = await render(<ProgressBar testID="bar" percent={20} />);

    await rerender(<ProgressBar testID="bar" percent={65} />);

    expect(getByTestId('bar-fill').props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ width: '65%' })])
    );
    expect(getByTestId('bar').props.accessibilityValue).toEqual({ now: 65, min: 0, max: 100 });
  });
});
