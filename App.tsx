import React, { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, BackHandler, StyleSheet, Text, View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AuthScreen } from './src/features/auth/screens/AuthScreen'
import { WelcomeScreen } from './src/features/auth/screens/WelcomeScreen'
import { AccountScreen } from './src/features/auth/screens/AccountScreen'
import { PrimaryButton } from './src/features/auth/components/PrimaryButton'
import { authService } from './src/features/auth/services/authService'
import type { Account, Credentials } from './src/features/auth/services/types'
import { colors } from './src/shared/theme/colors'

type Screen = 'welcome' | 'login' | 'register'
export default function App() {
  const [screen, setScreen] = useState<Screen>('welcome')
  const [account, setAccount] = useState<Account | null>(null)
  const [loading, setLoading] = useState(true)
  const [startupError, setStartupError] = useState('')
  const [retry, setRetry] = useState(0)
  const authenticating = useRef(false)
  const theme = colors.light
  const navigate = (next: Screen) => { if (!authenticating.current) setScreen(next) }
  useEffect(() => {
    let active = true
    setLoading(true)
    setStartupError('')
    authService.getSession().then(session => {
      if (active) setAccount(session)
    }).catch(() => {
      if (active) setStartupError('Je account kon niet worden geopend. Probeer het opnieuw.')
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [retry])
  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (authenticating.current) return true
      if (account || loading || startupError) return false
      if (screen === 'welcome') return false
      setScreen('welcome')
      return true
    })
    return () => listener.remove()
  }, [screen, account, loading, startupError])
  const authenticate = async (credentials: Credentials) => {
    if (authenticating.current) return
    authenticating.current = true
    try {
      const session = await (screen === 'register' ? authService.register(credentials) : authService.signIn(credentials))
      setAccount(session)
    } finally { authenticating.current = false }
  }
  return <SafeAreaProvider>{loading || startupError ? <View style={[styles.status, { backgroundColor: theme.surface }]}>
    {loading ? <ActivityIndicator size="large" color={theme.primary} accessibilityLabel="Account laden"/> : <>
      <Text accessibilityRole="alert" style={{ color: theme.error, marginBottom: 24 }}>{startupError}</Text>
      <PrimaryButton title="Opnieuw proberen" theme={theme} onPress={() => setRetry(value => value + 1)}/>
    </>}
  </View> : account ? <AccountScreen theme={theme} account={account} onSignOut={async () => { await authService.signOut(); setAccount(null); navigate('welcome') }}/>
    : screen === 'welcome'
    ? <WelcomeScreen theme={theme} onRegister={() => navigate('register')} onLogin={() => navigate('login')}/>
    : <AuthScreen key={screen} mode={screen} theme={theme} onBack={() => navigate('welcome')} onSwitch={() => navigate(screen === 'login' ? 'register' : 'login')} onSubmit={authenticate}/>}</SafeAreaProvider>
}

const styles = StyleSheet.create({ status: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 } })
