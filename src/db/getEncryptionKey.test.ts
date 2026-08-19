import * as SecureStore from 'expo-secure-store';
import { getOrCreateEncryptionKey } from './getEncryptionKey';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
}));

jest.mock('expo-crypto', () => ({
  getRandomBytesAsync: jest.fn(async () => new Uint8Array(32).fill(7)),
}));

describe('getOrCreateEncryptionKey', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns existing key from secure store without generating a new one', async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue('existing-key');

    const key = await getOrCreateEncryptionKey();

    expect(key).toBe('existing-key');
    expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
  });

  it('generates and persists a new key when none exists', async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);

    const key = await getOrCreateEncryptionKey();

    expect(key).toBe('07'.repeat(32));
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith('appx_db_encryption_key', '07'.repeat(32));
  });
});
