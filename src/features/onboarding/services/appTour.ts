import * as SecureStore from 'expo-secure-store'
import { parseAppTourProgress, type AppTourProgress } from '../models/appTour'

// SecureStore staat alleen letters, cijfers, punten, streepjes en underscores in sleutels toe.
// Een vaste hexcodering voorkomt botsingen tussen account-ID's en e-mailadressen.
const storageKey = (account: string) => 'restformore.app-tour.v2.' + account.split('').map(character => character.charCodeAt(0).toString(16).padStart(4, '0')).join('')
let pendingWrite: Promise<void> = Promise.resolve()

export async function readAppTourProgress(account: string): Promise<AppTourProgress | null> {
  return parseAppTourProgress(await SecureStore.getItemAsync(storageKey(account)))
}

export function saveAppTourProgress(account: string, progress: AppTourProgress): Promise<void> {
  const snapshot = JSON.stringify(progress)
  // Schrijf opeenvolgende tikken in volgorde, zodat een oudere stap niet de laatste keuze overschrijft.
  pendingWrite = pendingWrite.catch(() => {}).then(() => SecureStore.setItemAsync(storageKey(account), snapshot))
  return pendingWrite
}
