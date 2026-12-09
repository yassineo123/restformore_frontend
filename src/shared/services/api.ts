import Constants from 'expo-constants'
import { Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'
import { resolveApiBaseUrl } from './questions'

const accessTokenKey = 'restformore.backend.access-token'

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function getApiBaseUrl(): string {
  return resolveApiBaseUrl({
    configuredUrl: process.env.EXPO_PUBLIC_API_URL,
    developmentHost: Constants.expoConfig?.hostUri,
    platform: Platform.OS,
    development: __DEV__,
  })
}

export function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path
  return `${getApiBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`
}

export async function setApiAccessToken(token?: string) {
  if (token) await SecureStore.setItemAsync(accessTokenKey, token)
  else await SecureStore.deleteItemAsync(accessTokenKey)
}

export async function clearApiAccessToken() {
  await SecureStore.deleteItemAsync(accessTokenKey)
}

async function getApiAccessToken() {
  return SecureStore.getItemAsync(accessTokenKey)
}

function errorMessage(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim()) return value.trim()
  if (typeof value !== 'object' || value === null) return undefined
  const record = value as Record<string, unknown>
  for (const key of ['message', 'error', 'title', 'detail']) {
    const message = errorMessage(record[key])
    if (message) return message
  }
  return undefined
}

export type ApiRequestOptions = RequestInit & {
  authenticated?: boolean
  timeoutMs?: number
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { authenticated = true, timeoutMs = 10000, signal, headers, ...request } = options
  const controller = new AbortController()
  const abort = () => controller.abort()
  if (signal?.aborted) controller.abort()
  else signal?.addEventListener('abort', abort, { once: true })
  const timeout = setTimeout(abort, timeoutMs)
  const token = authenticated ? await getApiAccessToken() : null

  try {
    const response = await fetch(apiUrl(path), {
      ...request,
      credentials: 'include',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(request.body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    })
    const text = await response.text()
    let data: unknown = undefined
    if (text) {
      try { data = JSON.parse(text) } catch { data = text }
    }
    if (!response.ok) throw new ApiError(errorMessage(data) ?? 'De backendaanvraag is mislukt.', response.status)
    return data as T
  } finally {
    clearTimeout(timeout)
    signal?.removeEventListener('abort', abort)
  }
}
