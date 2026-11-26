import { useState } from 'react'
import { ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { PrimaryButton } from '../components/PrimaryButton'
import type { Account } from '../services/types'
import type { Theme } from '../../../shared/theme/colors'

export function AccountScreen({ theme, account, onSignOut }: { theme: Theme; account: Account; onSignOut: () => Promise<void> }) {
  const insets = useSafeAreaInsets()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const signOut = async () => {
    if (pending) return
    setPending(true)
    setError('')
    try { await onSignOut() }
    catch { setError('Uitloggen is niet gelukt. Probeer het opnieuw.') }
    finally { setPending(false) }
  }
  return <View style={[styles.root, { backgroundColor: theme.surface }]}>
    <StatusBar barStyle="dark-content"/>
    <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 24 }]}>
      <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>RestForMore</Text>
      <Text style={[styles.subtitle, { color: theme.ink }]}>Welkom</Text>
      <Text style={[styles.copy, { color: theme.muted }]}>Je bent ingelogd als {account.email}.</Text>
      <View style={styles.spacer}/>
      {error !== '' && <Text accessibilityRole="alert" style={[styles.copy, { color: theme.error }]}>{error}</Text>}
      <PrimaryButton title={pending ? 'Even geduld…' : 'Uitloggen'} theme={theme} disabled={pending} onPress={signOut}/>
    </ScrollView>
  </View>
}

const styles = StyleSheet.create({ root: { flex: 1 }, content: { flexGrow: 1, width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 30 }, title: { fontSize: 32, fontWeight: '700' }, subtitle: { fontSize: 24, marginTop: 40 }, copy: { fontSize: 16, lineHeight: 24, marginVertical: 16 }, spacer: { flexGrow: 1, minHeight: 40 } })
