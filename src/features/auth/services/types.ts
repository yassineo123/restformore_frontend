export type Credentials = { email: string; password: string }
export type Account = { id: string; email: string }

// Replace the implementation at authService.ts when an account API is available.
export interface AuthService {
  register(credentials: Credentials): Promise<Account>
  signIn(credentials: Credentials): Promise<Account>
  signOut(): Promise<void>
  getSession(): Promise<Account | null>
}

export class AuthError extends Error {}

export const normalizeEmail = (email: string) => email.trim().toLowerCase()
export const isEmail = (email: string) => email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)

export function validateCredentials({ email, password }: Credentials, register: boolean) {
  if (!isEmail(normalizeEmail(email))) throw new AuthError('Vul een geldig e-mailadres in.')
  if (!password || (register && password.length < 8)) throw new AuthError(register ? 'Gebruik minimaal 8 tekens.' : 'Vul je wachtwoord in.')
  if (password.length > 1024) throw new AuthError('Gebruik maximaal 1024 tekens voor je wachtwoord.')
}
