import { pbkdf2Async } from '@noble/hashes/pbkdf2.js'
import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js'
import { AuthError, normalizeEmail, validateCredentials } from './types.ts'
import type { Account, AuthService, Credentials } from './types.ts'

type Storage = {
  getItem(key: string): Promise<string | null>
  setItem(key: string, value: string): Promise<void>
  removeItem(key: string): Promise<void>
}
type StoredAccount = Account & { salt: string; passwordHash: string }
const sessionKey = 'rfm.local.session.v1'
const accountKey = (email: string) => `rfm.local.account.v1.${bytesToHex(sha256(utf8ToBytes(email)))}`
const hashPassword = async (password: string, salt: string) => bytesToHex(await pbkdf2Async(sha256, password, salt, { c: 600_000, dkLen: 32 }))

function parseAccount(value: string): StoredAccount {
  const account: unknown = JSON.parse(value)
  if (!account || typeof account !== 'object' ||
    !('id' in account) || typeof account.id !== 'string' ||
    !('email' in account) || typeof account.email !== 'string' ||
    !('salt' in account) || typeof account.salt !== 'string' || !/^[a-f0-9]{32}$/.test(account.salt) ||
    !('passwordHash' in account) || typeof account.passwordHash !== 'string' || !/^[a-f0-9]{64}$/.test(account.passwordHash)) {
    throw new Error('Invalid stored account')
  }
  return account as StoredAccount
}

function sameHash(left: string, right: string) {
  let difference = left.length ^ right.length
  for (let index = 0; index < left.length; index++) difference |= left.charCodeAt(index) ^ right.charCodeAt(index)
  return difference === 0
}

export function createLocalAuthService(storage: Storage, randomBytes: (size: number) => Promise<Uint8Array>): AuthService {
  // Serialize account/session mutations, including repeated taps and sign-out.
  let pending: Promise<unknown> = Promise.resolve()
  function run<T>(operation: () => Promise<T>): Promise<T> {
    const next = pending.then(operation).catch((error: unknown) => {
      if (error instanceof AuthError) throw error
      throw new AuthError('Je accountgegevens konden niet worden verwerkt. Probeer het opnieuw.')
    })
    pending = next.catch(() => undefined)
    return next
  }
  async function startSession(account: Account): Promise<Account> {
    await storage.setItem(sessionKey, accountKey(account.email))
    return { id: account.id, email: account.email }
  }
  return {
    register: (credentials: Credentials) => run(async () => {
      validateCredentials(credentials, true)
      const email = normalizeEmail(credentials.email)
      if (await storage.getItem(accountKey(email))) throw new AuthError('Er bestaat al een account met dit e-mailadres. Log in.')
      const salt = bytesToHex(await randomBytes(16))
      const account: StoredAccount = {
        id: bytesToHex(await randomBytes(16)), email, salt,
        passwordHash: await hashPassword(credentials.password, salt),
      }
      await storage.setItem(accountKey(email), JSON.stringify(account))
      return startSession(account)
    }),
    signIn: (credentials: Credentials) => run(async () => {
      validateCredentials(credentials, false)
      const stored = await storage.getItem(accountKey(normalizeEmail(credentials.email)))
      const account = stored ? parseAccount(stored) : null
      // Also derive a hash for unknown accounts.
      const hash = await hashPassword(credentials.password, account?.salt ?? '0'.repeat(32))
      if (!account || !sameHash(hash, account.passwordHash)) throw new AuthError('Het e-mailadres of wachtwoord klopt niet.')
      return startSession(account)
    }),
    signOut: () => run(() => storage.removeItem(sessionKey)),
    getSession: () => run(async () => {
      const key = await storage.getItem(sessionKey)
      if (!key) return null
      if (!/^rfm\.local\.account\.v1\.[a-f0-9]{64}$/.test(key)) {
        await storage.removeItem(sessionKey)
        return null
      }
      const stored = await storage.getItem(key)
      if (!stored) {
        await storage.removeItem(sessionKey)
        return null
      }
      const account = parseAccount(stored)
      return { id: account.id, email: account.email }
    }),
  }
}
