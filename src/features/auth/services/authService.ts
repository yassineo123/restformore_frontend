import * as SecureStore from 'expo-secure-store'
import { getRandomBytesAsync } from 'expo-crypto'
import { createLocalAuthService } from './localAuthService'
import type { AuthService } from './types'

// Native-only device accounts. No bundled accounts or fallback credentials.
// A future remote adapter can implement the same AuthService interface.
export const authService: AuthService = createLocalAuthService({
  getItem: key => SecureStore.getItemAsync(key),
  setItem: (key, value) => SecureStore.setItemAsync(key, value, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY }),
  removeItem: key => SecureStore.deleteItemAsync(key),
}, getRandomBytesAsync)
