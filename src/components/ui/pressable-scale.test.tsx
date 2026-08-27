import { fireEvent, render } from '@testing-library/react-native';
import { Text } from 'react-native';
import { PressableScale } from './pressable-scale';

describe('PressableScale', () => {
  it('renders its children', async () => {
    const { getByText } = await render(
      <PressableScale>
        <Text>Tap me</Text>
      </PressableScale>
    );

    expect(getByText('Tap me')).toBeTruthy();
  });

  it('calls onPress when pressed', async () => {
    const onPress = jest.fn();
    const { getByTestId } = await render(
      <PressableScale testID="target" onPress={onPress}>
        <Text>Tap me</Text>
      </PressableScale>
    );

    await fireEvent.press(getByTestId('target'));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not fire onPress while disabled', async () => {
    const onPress = jest.fn();
    const { getByTestId } = await render(
      <PressableScale testID="target" disabled onPress={onPress}>
        <Text>Tap me</Text>
      </PressableScale>
    );

    await fireEvent.press(getByTestId('target'));

    expect(onPress).not.toHaveBeenCalled();
  });

  it('still runs a caller-supplied onPressIn/onPressOut alongside the animation', async () => {
    const onPressIn = jest.fn();
    const onPressOut = jest.fn();
    const { getByTestId } = await render(
      <PressableScale testID="target" onPressIn={onPressIn} onPressOut={onPressOut}>
        <Text>Tap me</Text>
      </PressableScale>
    );

    await fireEvent(getByTestId('target'), 'pressIn');
    await fireEvent(getByTestId('target'), 'pressOut');

    expect(onPressIn).toHaveBeenCalledTimes(1);
    expect(onPressOut).toHaveBeenCalledTimes(1);
  });

  it('keeps the accessibility role it is given', async () => {
    const { getByRole } = await render(
      <PressableScale accessibilityRole="button" onPress={jest.fn()}>
        <Text>Tap me</Text>
      </PressableScale>
    );

    expect(getByRole('button')).toBeTruthy();
  });
});
