import { Colors } from './theme';

describe('theme colors', () => {
  it('exposes brand primary color for light and dark mode', () => {
    expect(Colors.light.primary).toBe('#1F9D55');
    expect(Colors.dark.primary).toBe('#34C77A');
  });

  it('exposes expense/income accent colors', () => {
    expect(Colors.light.expense).toBe('#E53935');
    expect(Colors.light.income).toBe('#1F9D55');
  });
});
