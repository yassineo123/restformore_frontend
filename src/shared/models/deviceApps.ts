export type DeviceApp = { id: string; name: string; usageMs: number; icon?: string | null }
export type DeviceAppsResult = { apps: DeviceApp[]; hasUsageAccess: boolean }

export function sortDeviceApps(apps: DeviceApp[], hasUsageAccess: boolean): DeviceApp[] {
  return [...apps].sort((a, b) => {
    const usage = hasUsageAccess ? b.usageMs - a.usageMs : 0
    return usage || a.name.localeCompare(b.name, 'nl', { sensitivity: 'base' }) || a.id.localeCompare(b.id)
  })
}

export function matchAppSelection(selection: string[], apps: DeviceApp[]): string[] {
  // Keep old session preferences (display names) usable after switching to package IDs.
  return [...new Set(selection.flatMap(value => {
    const app = apps.find(app => app.id === value) ?? apps.find(app => app.name === value)
    return app ? [app.id] : []
  }))]
}

export function appSelectionLabel(selection: string[]): string {
  if (!selection.length) return 'Geen apps geselecteerd'
  const apps = selection.filter(value => !value.startsWith('ios-category:') && !value.startsWith('ios-domain:')).length
  const categories = selection.filter(value => value.startsWith('ios-category:')).length
  const domains = selection.filter(value => value.startsWith('ios-domain:')).length
  return [
    apps ? `${apps} ${apps === 1 ? 'app' : 'apps'}` : '',
    categories ? `${categories} ${categories === 1 ? 'categorie' : 'categorieën'}` : '',
    domains ? `${domains} ${domains === 1 ? 'website' : 'websites'}` : '',
  ].filter(Boolean).join(', ') + ' geselecteerd'
}

export function formatAppUsage(milliseconds: number): string {
  if (milliseconds <= 0) return 'Niet gebruikt'
  const minutes = Math.floor(milliseconds / 60000)
  if (minutes === 0) return 'Minder dan 1 min'
  const hours = Math.floor(minutes / 60)
  return hours ? `${hours} u${minutes % 60 ? ` ${minutes % 60} min` : ''}` : `${minutes} min`
}
