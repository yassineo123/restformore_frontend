import { requireOptionalNativeModule } from 'expo'
import type { DeviceAppsResult } from '../models/deviceApps'

type DeviceAppsModule = {
  getApps(): Promise<DeviceAppsResult>
  openUsageAccessSettings(): Promise<void>
  pickApps(selected: string[], dark: boolean): Promise<string[] | null>
}

// Expo Go does not contain this local module. Keep the prototype usable there.
export const deviceApps = requireOptionalNativeModule<DeviceAppsModule>('RestForMoreDeviceApps')
