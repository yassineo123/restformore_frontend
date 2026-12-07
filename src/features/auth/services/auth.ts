import type { AuthError } from '@supabase/supabase-js'
import { supabase } from '../../../shared/services/supabase'

export type AuthCredentials = { mode: 'login' | 'register'; email: string; password: string }
export type AuthMessage = { kind: 'error' | 'info'; text: string }
export type AuthResult = { ok: boolean; authenticated?: boolean; confirmationRequired?: boolean; message?: AuthMessage }

const authRedirectUrl = process.env.EXPO_PUBLIC_AUTH_REDIRECT_URL ?? 'restformore://auth/callback'

function messageFor(error: AuthError, mode: AuthCredentials['mode']): AuthMessage {
  const text = error.message.toLowerCase()
  if (text.includes('invalid login credentials')) return { kind: 'error', text: 'E-mailadres of wachtwoord is onjuist.' }
  if (text.includes('email not confirmed')) return { kind: 'error', text: 'Bevestig eerst je e-mailadres via de ontvangen e-mail.' }
  if (text.includes('already registered') || text.includes('already been registered')) return { kind: 'error', text: 'Dit e-mailadres is al geregistreerd.' }
  if (text.includes('password')) return { kind: 'error', text: 'Het wachtwoord voldoet niet aan de vereisten.' }
  if (text.includes('rate limit') || text.includes('too many')) return { kind: 'error', text: 'Er zijn te veel verzoeken. Probeer het later opnieuw.' }
  return { kind: 'error', text: mode === 'register' ? 'Registreren is niet gelukt. Probeer het opnieuw.' : 'Inloggen is niet gelukt. Probeer het opnieuw.' }
}

export async function authenticate(credentials: AuthCredentials): Promise<AuthResult> {
  const email = credentials.email.trim()
  try {
    if (credentials.mode === 'register') {
      const { data, error } = await supabase.auth.signUp({
        email,
        password: credentials.password,
        options: { emailRedirectTo: authRedirectUrl },
      })
      if (error) return { ok: false, message: messageFor(error, credentials.mode) }
      if (!data.user) return { ok: false, message: { kind: 'error', text: 'Registreren is niet gelukt. Probeer het opnieuw.' } }
      if (!data.session) {
        return { ok: true, authenticated: false, confirmationRequired: true, message: { kind: 'info', text: 'Registratie gelukt. Controleer je e-mail om je account te bevestigen.' } }
      }
      return { ok: true, authenticated: true }
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password: credentials.password })
    if (error) return { ok: false, message: messageFor(error, credentials.mode) }
    return data.session
      ? { ok: true, authenticated: true }
      : { ok: false, message: { kind: 'error', text: 'Inloggen is niet gelukt. Probeer het opnieuw.' } }
  } catch {
    return { ok: false, message: { kind: 'error', text: 'Verbinding maken is niet gelukt. Probeer het later opnieuw.' } }
  }
}

export async function signOut() {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

export async function exchangeAuthCode(url: string) {
  const match = url.match(/[?&]code=([^&#]+)/)
  if (!match) return false
  const { error } = await supabase.auth.exchangeCodeForSession(decodeURIComponent(match[1]))
  if (error) throw error
  return true
}
