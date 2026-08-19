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
});
