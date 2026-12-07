import { createClient } from '@supabase/supabase-js'
import * as SecureStore from 'expo-secure-store'

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Supabase is niet geconfigureerd. Stel EXPO_PUBLIC_SUPABASE_URL en EXPO_PUBLIC_SUPABASE_ANON_KEY in.')
}

// SecureStore heeft op sommige platformen een limiet per waarde. Supabase-sessies
// kunnen groter worden dan die limiet, daarom bewaren we grote waarden in stukken.
const chunkSize = 1800
const maxChunks = 20

function chunkKey(key: string, index: number) {
  return `${key}.chunk.${index}`
}

async function removeChunks(key: string) {
  await Promise.all(Array.from({ length: maxChunks }, (_, index) => SecureStore.deleteItemAsync(chunkKey(key, index))))
}

const secureStorage = {
  async getItem(key: string) {
    const countValue = await SecureStore.getItemAsync(`${key}.count`)
    const count = countValue ? Number.parseInt(countValue, 10) : 0
    if (Number.isInteger(count) && count > 0) {
      const chunks = await Promise.all(Array.from({ length: count }, (_, index) => SecureStore.getItemAsync(chunkKey(key, index))))
      return chunks.every(chunk => chunk !== null) ? chunks.join('') : null
    }
    return SecureStore.getItemAsync(key)
  },

  async setItem(key: string, value: string) {
    await SecureStore.deleteItemAsync(key)
    await removeChunks(key)
    await SecureStore.deleteItemAsync(`${key}.count`)
    if (value.length <= chunkSize) {
      await SecureStore.setItemAsync(key, value)
      return
    }
    const chunks: string[] = []
    for (let index = 0; index < value.length; index += chunkSize) chunks.push(value.slice(index, index + chunkSize))
    if (chunks.length > maxChunks) throw new Error('De Supabase-sessie is te groot om veilig op te slaan.')
    await Promise.all(chunks.map((chunk, index) => SecureStore.setItemAsync(chunkKey(key, index), chunk)))
    await SecureStore.setItemAsync(`${key}.count`, String(chunks.length))
  },

  async removeItem(key: string) {
    await SecureStore.deleteItemAsync(key)
    await SecureStore.deleteItemAsync(`${key}.count`)
    await removeChunks(key)
  },
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: secureStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: 'pkce',
  },
})
