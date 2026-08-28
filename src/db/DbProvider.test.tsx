import { render, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';
import { DbProvider } from './DbProvider';

const mockCreateAppDb = jest.fn();
const mockRunMigrations = jest.fn();
const mockSeedDefaults = jest.fn(() => Promise.resolve());

jest.mock('./client', () => ({
  createAppDb: () => mockCreateAppDb(),
}));

jest.mock('./migrations', () => ({
  runMigrations: (...args: unknown[]) => mockRunMigrations(...args),
}));

jest.mock('@/features/category/categoryRepository', () => ({
  createCategoryRepository: () => ({ seedDefaults: () => mockSeedDefaults() }),
}));

describe('DbProvider', () => {
  beforeEach(() => {
    mockCreateAppDb.mockReset();
    mockRunMigrations.mockReset();
    mockSeedDefaults.mockClear();
  });

  it('renders its children once the database is ready', async () => {
    mockCreateAppDb.mockResolvedValue({});

    const { getByText } = await render(
      <DbProvider>
        <Text>ready</Text>
      </DbProvider>
    );

    await waitFor(() => expect(getByText('ready')).toBeTruthy());
  });

  it('says what went wrong instead of hanging when the database cannot be opened', async () => {
    // Everything below this provider — including the overlay that hides the
    // native splash — only mounts once the database resolves. Swallowing a
    // failure here left the app on the splash screen indefinitely with nothing
    // to explain it, on the device or in the logs.
    mockCreateAppDb.mockRejectedValue(new Error('SecureStore unavailable'));

    const { getByTestId, queryByText } = await render(
      <DbProvider>
        <Text>ready</Text>
      </DbProvider>
    );

    await waitFor(() => expect(getByTestId('db-error')).toBeTruthy());
    expect(queryByText('ready')).toBeNull();
  });

  it('reports a failure that happens during migration, not just on open', async () => {
    mockCreateAppDb.mockResolvedValue({});
    mockRunMigrations.mockImplementation(() => {
      throw new Error('migration failed');
    });

    const { getByTestId } = await render(
      <DbProvider>
        <Text>ready</Text>
      </DbProvider>
    );

    await waitFor(() => expect(getByTestId('db-error')).toBeTruthy());
  });
});
