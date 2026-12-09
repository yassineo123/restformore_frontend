import { ApiError, apiRequest, clearApiAccessToken, setApiAccessToken } from '../../../shared/services/api'

export type AuthCredentials = { mode: 'login' | 'register'; email: string; password: string }
export type AuthMessage = { kind: 'error' | 'info'; text: string }
export type AuthUser = { id?: string; email: string; name?: string }
export type AuthSession = { user: AuthUser; accessToken?: string; refreshToken?: string }
export type AuthResult = { ok: boolean; authenticated?: boolean; confirmationRequired?: boolean; session?: AuthSession; message?: AuthMessage }

type AuthResponse = {
  authenticated?: boolean
  confirmationRequired?: boolean
  emailConfirmationRequired?: boolean
  accessToken?: string
  access_token?: string
  token?: string
  refreshToken?: string
  refresh_token?: string
  user?: Partial<AuthUser>
  session?: {
    accessToken?: string
    access_token?: string
    refreshToken?: string
    refresh_token?: string
    user?: Partial<AuthUser>
  }
}

const authPaths = {
  register: () => process.env.EXPO_PUBLIC_AUTH_REGISTER_PATH ?? '/api/auth/register',
  login: () => process.env.EXPO_PUBLIC_AUTH_LOGIN_PATH ?? '/api/auth/login',
  logout: () => process.env.EXPO_PUBLIC_AUTH_LOGOUT_PATH ?? '/api/auth/logout',
  session: () => process.env.EXPO_PUBLIC_AUTH_SESSION_PATH ?? '/api/auth/session',
  confirm: () => process.env.EXPO_PUBLIC_AUTH_CONFIRM_PATH ?? '/api/auth/confirm-email',
}

function messageFor(error: unknown, mode: AuthCredentials['mode']): AuthMessage {
  const text = error instanceof Error ? error.message.toLowerCase() : ''
  if (text.includes('invalid login') || text.includes('invalid credentials') || text.includes('incorrect')) return { kind: 'error', text: 'E-mailadres of wachtwoord is onjuist.' }
  if (text.includes('not confirmed') || text.includes('unverified')) return { kind: 'error', text: 'Bevestig eerst je e-mailadres via de ontvangen e-mail.' }
  if (text.includes('already') || text.includes('exists')) return { kind: 'error', text: 'Dit e-mailadres is al geregistreerd.' }
  if (text.includes('password')) return { kind: 'error', text: 'Het wachtwoord voldoet niet aan de vereisten.' }
  if (text.includes('rate limit') || text.includes('too many')) return { kind: 'error', text: 'Er zijn te veel verzoeken. Probeer het later opnieuw.' }
  return { kind: 'error', text: mode === 'register' ? 'Registreren is niet gelukt. Probeer het opnieuw.' : 'Inloggen is niet gelukt. Probeer het opnieuw.' }
}

function stringValue(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

function sessionFromResponse(data: AuthResponse | null | undefined, fallbackEmail = ''): AuthSession | null {
  if (!data) return null
  const nested = data.session
  const accessToken = stringValue(data.accessToken) ?? stringValue(data.access_token) ?? stringValue(data.token) ?? stringValue(nested?.accessToken) ?? stringValue(nested?.access_token)
  const refreshToken = stringValue(data.refreshToken) ?? stringValue(data.refresh_token) ?? stringValue(nested?.refreshToken) ?? stringValue(nested?.refresh_token)
  const rawUser = data.user ?? nested?.user
  const email = stringValue(rawUser?.email) ?? fallbackEmail
  if (!email && !accessToken) return null
  return { user: { id: stringValue(rawUser?.id), email }, accessToken, refreshToken }
}

async function storeSession(session: AuthSession | null) {
  await setApiAccessToken(session?.accessToken)
}

export async function authenticate(credentials: AuthCredentials): Promise<AuthResult> {
  const email = credentials.email.trim()
  try {
    const data = await apiRequest<AuthResponse>(authPaths[credentials.mode](), {
      method: 'POST',
      authenticated: false,
      body: JSON.stringify({ email, password: credentials.password }),
    })
    const confirmationRequired = credentials.mode === 'register'
      && (data.confirmationRequired === true || data.emailConfirmationRequired === true || (!data.session && !data.accessToken && !data.access_token && !data.token))
    const session = confirmationRequired ? null : sessionFromResponse(data, email)
    if (session) await storeSession(session)
    if (confirmationRequired) {
      return { ok: true, authenticated: false, confirmationRequired: true, message: { kind: 'info', text: 'Registratie gelukt. Controleer je e-mail om je account te bevestigen.' } }
    }
    return session || data.authenticated !== false
      ? { ok: true, authenticated: true, session: session ?? { user: { email } } }
      : { ok: false, message: messageFor(new Error('no session'), credentials.mode) }
  } catch (error) {
    return { ok: false, message: messageFor(error, credentials.mode) }
  }
}

export async function getCurrentSession(): Promise<AuthSession | null> {
  try {
    const data = await apiRequest<AuthResponse>(authPaths.session())
    const session = sessionFromResponse(data)
    if (session) await storeSession(session)
    return session
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) await clearApiAccessToken()
    return null
  }
}

export async function signOut() {
  try { await apiRequest<void>(authPaths.logout(), { method: 'POST' }) }
  finally { await clearApiAccessToken() }
}

export async function exchangeAuthCode(url: string) {
  const match = url.match(/[?&]code=([^&#]+)/)
  if (!match) return false
  const data = await apiRequest<AuthResponse>(authPaths.confirm(), {
    method: 'POST',
    authenticated: false,
    body: JSON.stringify({ code: decodeURIComponent(match[1]) }),
  })
  const session = sessionFromResponse(data)
  if (session) await storeSession(session)
  return true
}
