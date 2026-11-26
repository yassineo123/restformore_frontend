import assert from 'node:assert/strict'
import { randomBytes, pbkdf2Sync } from 'node:crypto'
import { test } from 'node:test'
import { createLocalAuthService } from '../src/features/auth/services/localAuthService.ts'
import { validateCredentials } from '../src/features/auth/services/types.ts'

const credentials = { email: 'persoon@example.com', password: 'eigen-wachtwoord' }
function fixture() {
  const data = new Map()
  const storage = {
    getItem: async key => data.get(key) ?? null,
    setItem: async (key, value) => { data.set(key, value) },
    removeItem: async key => { data.delete(key) },
  }
  const create = () => createLocalAuthService(storage, async size => new Uint8Array(randomBytes(size)))
  return { data, storage, create, auth: create() }
}

test('a fresh install has no accounts or active session', async () => {
  const { auth, data } = fixture()
  assert.equal(await auth.getSession(), null)
  assert.equal(data.size, 0)
})

test('registration persists a salted password hash and starts a session', async () => {
  const { auth, data, create } = fixture()
  const account = await auth.register({ ...credentials, email: ' Persoon@Example.com ' })
  assert.deepEqual(Object.keys(account).sort(), ['email', 'id'])
  assert.equal(account.email, credentials.email)
  assert.deepEqual(await create().getSession(), account)
  const stored = JSON.parse([...data.values()].find(value => value.startsWith('{')))
  assert.equal(stored.passwordHash, pbkdf2Sync(credentials.password, stored.salt, 600_000, 32, 'sha256').toString('hex'))
  assert.equal([...data.values()].some(value => value.includes(credentials.password)), false)
  assert.equal('password' in stored, false)
})

test('logout persists and the same account can log in again after a restart', async () => {
  const { auth, create } = fixture()
  const account = await auth.register(credentials)
  await auth.signOut()
  const restarted = create()
  assert.equal(await restarted.getSession(), null)
  assert.deepEqual(await restarted.signIn({ ...credentials, email: ' PERSOON@EXAMPLE.COM ' }), account)
})

test('incorrect passwords and unknown accounts never create a session', async () => {
  const { auth } = fixture()
  await auth.register(credentials)
  await auth.signOut()
  for (const attempt of [
    { ...credentials, password: 'verkeerd-wachtwoord' },
    { ...credentials, email: 'onbekend@example.com' },
  ]) {
    await assert.rejects(auth.signIn(attempt), /Het e-mailadres of wachtwoord klopt niet/)
    assert.equal(await auth.getSession(), null)
  }
})

test('duplicate registration cannot overwrite a password, including concurrent attempts', async () => {
  const { auth } = fixture()
  const attempts = await Promise.allSettled([
    auth.register(credentials),
    auth.register({ email: ' PERSOON@example.com ', password: 'ander-wachtwoord' }),
  ])
  assert.equal(attempts[0].status, 'fulfilled')
  assert.equal(attempts[1].status, 'rejected')
  assert.match(attempts[1].reason.message, /Er bestaat al een account/)
  await auth.signOut()
  assert.equal((await auth.signIn(credentials)).email, credentials.email)
})

test('different accounts receive independent salts and identities', async () => {
  const { auth, data } = fixture()
  await auth.register(credentials)
  await auth.signOut()
  await auth.register({ ...credentials, email: 'tweede@example.com' })
  const accounts = [...data.values()].filter(value => value.startsWith('{')).map(value => JSON.parse(value))
  assert.notEqual(accounts[0].salt, accounts[1].salt)
  assert.notEqual(accounts[0].passwordHash, accounts[1].passwordHash)
  assert.notEqual(accounts[0].id, accounts[1].id)
})

test('invalid input does not create an account', async () => {
  const { auth, data } = fixture()
  await assert.rejects(auth.register({ ...credentials, email: 'ongeldig' }), /geldig e-mailadres/)
  await assert.rejects(auth.register({ ...credentials, password: 'kort' }), /minimaal 8/)
  assert.equal(data.size, 0)
  assert.throws(() => validateCredentials({ ...credentials, password: 'a'.repeat(1025) }, true), /maximaal 1024/)
})

test('storage failures do not report success or expose internal errors', async () => {
  const { auth, storage } = fixture()
  storage.setItem = async () => { throw new Error('private storage error') }
  await assert.rejects(auth.register(credentials), /^Error: Je accountgegevens konden niet worden verwerkt/)
  assert.equal(await auth.getSession(), null)
})

test('a failed logout retains the session until removal succeeds', async () => {
  const { auth, storage } = fixture()
  const account = await auth.register(credentials)
  const remove = storage.removeItem
  storage.removeItem = async () => { throw new Error('storage failure') }
  await assert.rejects(auth.signOut(), /Probeer het opnieuw/)
  assert.deepEqual(await auth.getSession(), account)
  storage.removeItem = remove
  await auth.signOut()
  assert.equal(await auth.getSession(), null)
})

test('a missing account invalidates its persisted session', async () => {
  const { auth, data } = fixture()
  await auth.register(credentials)
  for (const key of data.keys()) if (key.includes('.account.')) data.delete(key)
  assert.equal(await auth.getSession(), null)
  assert.equal(data.size, 0)
})
