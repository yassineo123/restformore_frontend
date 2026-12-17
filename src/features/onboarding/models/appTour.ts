import type { Tab } from '../../../shared/models/app'

export const appTourSteps: readonly { id: 'intro' | Tab; tab?: Tab; title: string; description: string }[] = [
  { id: 'intro', title: 'Meer ruimte voor rust.', description: 'Welkom bij RestForMore. We geven je een korte uitleg over de vier schermen van de app. Zo vind je straks makkelijk je weg.' },
  { id: 'home', tab: 'home', title: 'Jouw plannen, op één plek.', description: 'Op het scherm Plannen vind je al je plannen. Met de plusknop maak je een nieuw plan. Tik op een bestaand plan om het te bewerken.' },
  { id: 'routine', tab: 'routine', title: 'Start jouw routine', description: 'Je begint met een korte vragenlijst over jouw gewoontes en rust. Een persoonlijk 14-daags plan op basis van jouw antwoorden komt later beschikbaar.' },
  { id: 'notifications', tab: 'notifications', title: 'Blijf op de hoogte.', description: 'Bij Notificaties vind je je meldingen. Open een melding of kies ‘Alles gelezen’. Het getal bij de bel toont hoeveel er nog ongelezen zijn.' },
  { id: 'profile', tab: 'profile', title: 'Maak RFM eigen.', description: 'In Profiel vind je je gegevens en instellingen. Wil je deze uitleg later nog eens zien? Kies in Instellingen voor ‘Uitleg opnieuw starten’.' },
]

export type AppTourStatus = 'inProgress' | 'skipped' | 'completed'
export type AppTourProgress = { version: 2; status: AppTourStatus; step: number }
export type TourRect = { x: number; y: number; width: number; height: number }
export type TourTargets = Partial<Record<Tab, TourRect>>

export function getAppTourAccount(user: { id?: string; email: string } | null | undefined): string | null {
  if (user?.id?.trim()) return `id:${user.id.trim()}`
  const email = user?.email.trim().toLowerCase()
  return email ? `email:${email}` : null
}

export function parseAppTourProgress(value: string | null): AppTourProgress | null {
  if (!value) return null
  try {
    const data: unknown = JSON.parse(value)
    if (typeof data !== 'object' || data === null) return null
    const record = data as Record<string, unknown>
    if (record.version !== 2 || !['inProgress', 'skipped', 'completed'].includes(String(record.status))
      || typeof record.step !== 'number' || !Number.isInteger(record.step) || record.step < 0 || record.step >= appTourSteps.length) return null
    return { version: 2, status: record.status as AppTourStatus, step: record.step }
  } catch { return null }
}

export function getTourCardLayout(width: number, height: number, insets: { top: number; bottom: number; left: number; right: number }, target?: TourRect, intro = false) {
  const cardWidth = Math.min(440, Math.max(0, width - insets.left - insets.right - 32))
  const center = target ? target.x + target.width / 2 : width / 2
  const left = Math.max(insets.left + 16, Math.min(center - cardWidth / 2, width - insets.right - 16 - cardWidth))
  const bottom = intro ? insets.bottom + 24 : Math.max(insets.bottom + 16, height - (target?.y ?? height - insets.bottom - 72) + 16)
  return {
    width: cardWidth, left, bottom,
    maxHeight: Math.max(0, height - bottom - insets.top - 16),
    pointerLeft: Math.max(16, Math.min(center - left - 9, cardWidth - 34)),
  }
}
