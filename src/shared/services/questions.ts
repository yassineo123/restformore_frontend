import Constants from 'expo-constants'
import { Platform } from 'react-native'
import type { Question } from '../models/questionnaire'

export function resolveApiBaseUrl({ configuredUrl, developmentHost, platform, development }: {
  configuredUrl?: string
  developmentHost?: string
  platform: string
  development: boolean
}): string {
  if (configuredUrl?.trim()) {
    const url = new URL(configuredUrl.trim())
    if (!['http:', 'https:'].includes(url.protocol) || url.search || url.hash) {
      throw new Error('Gebruik een HTTP- of HTTPS-basisadres voor de backend.')
    }
    return url.toString().replace(/\/+$/, '')
  }
  if (!development) throw new Error('Het backendadres is niet ingesteld.')

  // Expo Go en de backend draaien tijdens lokale ontwikkeling op dezelfde computer.
  const url = new URL(developmentHost ? `http://${developmentHost}` : 'http://localhost')
  if (platform === 'android' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
    url.hostname = '10.0.2.2'
  }
  url.port = '5062'
  return url.origin
}

function hasIdAndText(value: unknown): value is { id: number; text: string } {
  if (typeof value !== 'object' || value === null) return false
  const item = value as Record<string, unknown>
  return typeof item.id === 'number' && Number.isSafeInteger(item.id) && item.id > 0
    && typeof item.text === 'string' && item.text.trim().length > 0
}

function parseQuestions(data: unknown): Question[] {
  const invalid = () => new Error('De vragenlijst bevat ongeldige gegevens.')
  if (!Array.isArray(data)) throw invalid()
  const questionIds = new Set<number>()
  return data.map((item: unknown) => {
    if (!hasIdAndText(item) || questionIds.has(item.id)) throw invalid()
    questionIds.add(item.id)
    const options = (item as Record<string, unknown>).options
    if (!Array.isArray(options) || !options.length) throw invalid()
    const optionIds = new Set<number>()
    return {
      id: item.id,
      text: item.text,
      options: options.map((option: unknown) => {
        if (!hasIdAndText(option) || optionIds.has(option.id)) throw invalid()
        optionIds.add(option.id)
        return { id: option.id, text: option.text }
      }),
    }
  })
}

export async function getQuestions(signal?: AbortSignal): Promise<Question[]> {
  const baseUrl = resolveApiBaseUrl({
    configuredUrl: process.env.EXPO_PUBLIC_API_URL,
    developmentHost: Constants.expoConfig?.hostUri,
    platform: Platform.OS,
    development: __DEV__,
  })
  const controller = new AbortController()
  const abort = () => controller.abort()
  if (signal?.aborted) controller.abort()
  else signal?.addEventListener('abort', abort, { once: true })
  const timeout = setTimeout(abort, 10000)
  try {
    const path = process.env.EXPO_PUBLIC_QUESTION_PATH ?? '/api/question'
    const response = await fetch(`${baseUrl}${path.startsWith('/') ? path : `/${path}`}`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
    if (!response.ok) throw new Error('De vragen konden niet worden opgehaald.')
    return parseQuestions(await response.json())
  } finally {
    clearTimeout(timeout)
    signal?.removeEventListener('abort', abort)
  }
}
