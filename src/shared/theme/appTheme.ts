export const appThemes = {
  light: {
    dark: false, skyTop: '#F7DDBD', skyBottom: '#F2B98F', surface: '#FBF4EC', card: '#FFFFFF',
    ink: '#55361C', muted: '#795A43', border: '#AD8668', divider: '#E9DCCB',
    soft: '#F7D9BC', active: '#F5E7D8', primary: '#55361C', primaryText: '#FFFFFF', accentText: '#55361C',
    accent: '#E5A335', error: '#A52C2C', backButton: '#FFFFFF99',
    skyCurve: '#FFFFFF38', skyCurveFaint: '#FFFFFF24', particle: '#FFF8E5', warmParticle: '#C99564',
  },
  dark: {
    dark: true, skyTop: '#291B31', skyBottom: '#402940', surface: '#24192B', card: '#35213E',
    ink: '#FBF4EC', muted: '#D3BAC9', border: '#A18B9F', divider: '#4A3452',
    soft: '#624054', active: '#45334C', primary: '#F7D9BC', primaryText: '#35213E', accentText: '#35213E',
    accent: '#E5A335', error: '#FFB4AC', backButton: '#45334C',
    skyCurve: '#FFFFFF0A', skyCurveFaint: '#FFFFFF08', particle: '#FFF2CF', warmParticle: '#FFF2CF',
  },
}
export type AppTheme = typeof appThemes.light
export type AppColorScheme = keyof typeof appThemes
export type Appearance = 'system' | AppColorScheme

type ThemeColor = Exclude<keyof AppTheme, 'dark'>
const themeColors = Object.keys(appThemes.light).filter((key): key is ThemeColor => key !== 'dark')

function blendHexColor(from: string, to: string, progress: number) {
  const start = from.padEnd(9, 'F')
  const end = to.padEnd(9, 'F')
  let color = '#'

  for (let index = 1; index < 9; index += 2) {
    const first = Number.parseInt(start.slice(index, index + 2), 16)
    const last = Number.parseInt(end.slice(index, index + 2), 16)
    const channel = Math.round(first + (last - first) * progress)
    color += channel.toString(16).padStart(2, '0')
  }

  return color.endsWith('ff') ? color.slice(0, 7) : color
}

export function blendAppTheme(progress: number): AppTheme {
  if (progress <= 0) return appThemes.light
  if (progress >= 1) return appThemes.dark

  const theme = { ...appThemes.light, dark: progress >= 0.5 }
  for (const key of themeColors) {
    theme[key] = blendHexColor(appThemes.light[key], appThemes.dark[key], progress)
  }
  return theme
}
