import React, { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Alert, AppState, FlatList, Image, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { CheckCircle2, ChevronRight, Circle } from 'lucide-react-native'
import { Button, ui } from '../../../shared/components/AppUI'
import { appChoices } from '../../../shared/models/app'
import { appSelectionLabel, formatAppUsage, matchAppSelection, sortDeviceApps, type DeviceAppsResult } from '../../../shared/models/deviceApps'
import { deviceApps } from '../../../shared/services/deviceApps'
import { appThemes, type AppTheme } from '../../../shared/theme/appTheme'

const pickerTheme: AppTheme = { ...appThemes.light, surface: '#FFFFFF' }

export function AppSelectionField({ theme, value, onChange }: { theme: AppTheme; value: string[]; onChange: (apps: string[]) => void }) {
  const [open, setOpen] = useState(false)
  const [selection, setSelection] = useState(value)
  const [catalog, setCatalog] = useState<DeviceAppsResult>()
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [picking, setPicking] = useState(false)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const insets = useSafeAreaInsets()
  const preview = !deviceApps || (Platform.OS !== 'android' && Platform.OS !== 'ios')
  const sortedApps = useMemo(() => sortDeviceApps(catalog?.apps ?? [], catalog?.hasUsageAccess ?? false), [catalog])
  const filteredApps = useMemo(() => {
    const search = query.trim().toLocaleLowerCase('nl')
    return sortedApps.filter(app => app.name.toLocaleLowerCase('nl').includes(search))
  }, [sortedApps, query])

  useEffect(() => {
    if (!open) return
    if (preview) {
      setCatalog({ apps: appChoices.map(name => ({ id: name, name, usageMs: 0 })), hasUsageAccess: false })
      setLoading(false)
      return
    }
    if (Platform.OS !== 'android' || !deviceApps) return
    const nativeModule = deviceApps
    let active = true
    let request = 0
    const load = async () => {
      const currentRequest = ++request
      setLoading(true)
      setError('')
      try {
        const result = await nativeModule.getApps()
        if (!active || currentRequest !== request) return
        setCatalog(result)
        setSelection(current => matchAppSelection(current, result.apps))
      } catch {
        if (active && currentRequest === request) setError('Je apps konden niet worden geladen. Probeer het opnieuw.')
      } finally {
        if (active && currentRequest === request) setLoading(false)
      }
    }
    void load()
    const listener = AppState.addEventListener('change', state => { if (state === 'active') void load() })
    return () => { active = false; listener.remove() }
  }, [open, preview, reload])

  const showPicker = async () => {
    Keyboard.dismiss()
    if (picking) return
    if (Platform.OS === 'ios' && deviceApps) {
      setPicking(true)
      try {
        const selected = await deviceApps.pickApps(value, false)
        if (selected !== null) onChange(selected)
      } catch {
        Alert.alert('Apps kiezen niet gelukt', 'Geef RestForMore toegang tot Schermtijd om apps te kiezen en probeer het opnieuw.')
      } finally {
        setPicking(false)
      }
      return
    }
    setSelection([...value])
    setQuery('')
    setError('')
    setCatalog(undefined)
    setLoading(!preview)
    setOpen(true)
  }
  const requestUsageAccess = async () => {
    try { await deviceApps?.openUsageAccessSettings() }
    catch { setError('De instellingen voor gebruikstoegang konden niet worden geopend.') }
  }

  return <>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Apps blokkeren, ${appSelectionLabel(value)}`}
      accessibilityHint="Opent de appselectie"
      accessibilityState={{ disabled: picking, busy: picking }}
      disabled={picking}
      onPress={() => { void showPicker() }}
      style={({ pressed }) => [styles.field, { backgroundColor: theme.card, borderColor: theme.divider, opacity: pressed ? 0.7 : 1 }]}
    >
      <View style={{ flex: 1 }}>
        <Text style={{ color: theme.ink, fontSize: 13, fontWeight: '700' }}>Apps blokkeren</Text>
        <Text numberOfLines={1} style={{ color: theme.muted, fontSize: 13, marginTop: 3 }}>{appSelectionLabel(value)}</Text>
      </View>
      {picking ? <ActivityIndicator color={theme.primary}/> : <ChevronRight color={theme.muted} size={20}/>}
    </Pressable>
    {open && <Modal transparent onRequestClose={() => setOpen(false)}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={[styles.overlay, { paddingTop: Math.max(insets.top, 16), paddingBottom: Math.max(insets.bottom, 16) }]}>
        <View accessibilityViewIsModal style={[styles.dialog, { backgroundColor: pickerTheme.surface }]}>
          <View style={styles.dialogHeader}>
            <Text accessibilityRole="header" style={[ui.heading, { color: pickerTheme.ink }]}>Apps blokkeren</Text>
            <TextInput accessibilityLabel="Zoek een app" placeholder="Zoek een app" placeholderTextColor={pickerTheme.muted} autoCapitalize="none" autoCorrect={false} returnKeyType="done" onSubmitEditing={() => Keyboard.dismiss()} value={query} onChangeText={setQuery} style={[styles.search, { color: pickerTheme.ink, backgroundColor: pickerTheme.card, borderColor: pickerTheme.divider }]}/>
          </View>
          {loading ? <View style={styles.empty}><ActivityIndicator color={pickerTheme.primary}/><Text style={[styles.hint, { color: pickerTheme.muted }]}>Apps laden…</Text></View> : error ? <View style={styles.empty}><Text accessibilityRole="alert" style={[styles.hint, { color: pickerTheme.error }]}>{error}</Text><Button theme={pickerTheme} title="Opnieuw proberen" secondary onPress={() => setReload(current => current + 1)}/></View> : <FlatList
            data={filteredApps}
            keyExtractor={app => app.id}
            style={{ flex: 1 }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            ListHeaderComponent={<View style={styles.listHeader}>
              <Text style={[styles.hint, { color: pickerTheme.muted }]}>{preview ? 'Voorbeeldapps. Deze versie kan je geïnstalleerde apps niet uitlezen.' : catalog?.hasUsageAccess ? 'Meest gebruikt bovenaan · afgelopen 7 dagen' : 'Alle apps · alfabetisch'}</Text>
              {!preview && catalog && !catalog.hasUsageAccess && <Pressable accessibilityRole="button" onPress={() => { void requestUsageAccess() }} style={[styles.permission, { backgroundColor: pickerTheme.soft }]}>
                <View style={{ flex: 1 }}><Text style={{ color: pickerTheme.ink, fontSize: 13, fontWeight: '700' }}>Gebruikstoegang instellen</Text><Text style={{ color: pickerTheme.muted, fontSize: 12, lineHeight: 17, marginTop: 3 }}>Geef toegang om je meest gebruikte apps bovenaan te tonen.</Text></View>
                <ChevronRight color={pickerTheme.ink} size={20}/>
              </Pressable>}
            </View>}
            ListEmptyComponent={<View style={styles.empty}><Text style={[styles.hint, { color: pickerTheme.muted }]}>{query.trim() ? 'Geen apps gevonden.' : 'Geen apps beschikbaar.'}</Text></View>}
            renderItem={({ item }) => {
              const selected = selection.includes(item.id)
              return <Pressable accessibilityRole="checkbox" accessibilityLabel={item.name} accessibilityState={{ checked: selected }} onPress={() => setSelection(current => current.includes(item.id) ? current.filter(id => id !== item.id) : [...current, item.id])} style={({ pressed }) => [styles.app, { borderColor: pickerTheme.divider, backgroundColor: selected ? pickerTheme.active : 'transparent', opacity: pressed ? 0.7 : 1 }]}>
                {item.icon ? <Image source={{ uri: item.icon }} style={styles.icon}/> : <View style={[styles.icon, { backgroundColor: pickerTheme.soft, alignItems: 'center', justifyContent: 'center' }]}><Text style={{ color: pickerTheme.ink, fontSize: 20, fontWeight: '700' }}>{item.name.slice(0, 1)}</Text></View>}
                <View style={{ flex: 1 }}><Text style={{ color: pickerTheme.ink, fontSize: 15, fontWeight: '700' }}>{item.name}</Text>{catalog?.hasUsageAccess && <Text style={{ color: pickerTheme.muted, fontSize: 12, marginTop: 4 }}>{formatAppUsage(item.usageMs)}</Text>}</View>
                {selected ? <CheckCircle2 color={pickerTheme.primary} size={23}/> : <Circle color={pickerTheme.border} size={23}/>}
              </Pressable>
            }}
          />}
          <View style={[styles.dialogFooter, { borderColor: pickerTheme.divider }]}>
            <Text style={{ color: pickerTheme.muted, fontSize: 12, marginBottom: 8 }}>{appSelectionLabel(selection)} · Appblokkering is nog niet gekoppeld.</Text>
            <View style={styles.actions}>
              <Pressable accessibilityRole="button" onPress={() => { Keyboard.dismiss(); setOpen(false) }} style={[styles.action, { borderColor: pickerTheme.primary }]}><Text style={{ color: pickerTheme.ink, fontSize: 15, fontWeight: '700' }}>Annuleren</Text></Pressable>
              <Pressable accessibilityRole="button" accessibilityState={{ disabled: loading || !!error }} disabled={loading || !!error} onPress={() => { Keyboard.dismiss(); onChange(selection); setOpen(false) }} style={[styles.action, { backgroundColor: pickerTheme.primary, borderColor: pickerTheme.primary, opacity: loading || error ? 0.5 : 1 }]}><Text style={{ color: pickerTheme.primaryText, fontSize: 15, fontWeight: '700' }}>Gereed</Text></Pressable>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>}
  </>
}

const styles = StyleSheet.create({
  field: { minHeight: 56, borderWidth: 1, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', gap: 12 },
  overlay: { flex: 1, backgroundColor: '#00000080', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  dialog: { width: '100%', maxWidth: 520, height: '90%', borderRadius: 24, overflow: 'hidden' },
  dialogHeader: { padding: 18, paddingBottom: 12 },
  listHeader: { paddingHorizontal: 18, paddingBottom: 12 },
  hint: { fontSize: 13, lineHeight: 19, marginTop: 8 },
  permission: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, padding: 12, marginTop: 12 },
  search: { minHeight: 44, borderWidth: 1, borderRadius: 14, fontSize: 15, paddingHorizontal: 12, paddingVertical: 10, marginTop: 12 },
  app: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 12, borderBottomWidth: 1 },
  icon: { width: 36, height: 36, borderRadius: 8 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 18 },
  dialogFooter: { borderTopWidth: 1, padding: 12 },
  actions: { flexDirection: 'row', gap: 8 },
  action: { flex: 1, minHeight: 44, borderWidth: 1.5, borderRadius: 24, paddingHorizontal: 8, paddingVertical: 10, alignItems: 'center', justifyContent: 'center' },
})
