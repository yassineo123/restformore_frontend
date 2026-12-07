import React, { useState } from 'react'
import { Keyboard, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, Field, Header, Page, Toggle, ui } from '../../../shared/components/AppUI'
import { validatePlan, type Plan, type PlanDraft } from '../../../shared/models/app'
import type { AppTheme } from '../../../shared/theme/appTheme'
import { AppSelectionField } from '../components/AppSelectionField'
import { TimeField } from '../components/TimeField'

const weekdays = [{ day: 1, label: 'ma' }, { day: 2, label: 'di' }, { day: 3, label: 'wo' }, { day: 4, label: 'do' }, { day: 5, label: 'vr' }, { day: 6, label: 'za' }, { day: 0, label: 'zo' }]

export function NewPlanScreen({ theme, onBack, onSave, initialApps, initialPlan }: { theme: AppTheme; onBack: () => void; onSave: (plan: PlanDraft) => void; initialApps: string[]; initialPlan?: Plan }) {
  const { height } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const [name, setName] = useState(initialPlan?.name ?? '')
  const [days, setDays] = useState(initialPlan?.days ?? [1, 2, 3, 4, 5])
  const [start, setStart] = useState(initialPlan?.start ?? '22:00')
  const [end, setEnd] = useState(initialPlan?.end ?? '06:00')
  const [apps, setApps] = useState(initialPlan?.apps ?? initialApps)
  const [reminder, setReminder] = useState(initialPlan?.reminder ?? true)
  const [error, setError] = useState('')
  const [viewportHeight, setViewportHeight] = useState(height)
  const availableHeight = viewportHeight - insets.top - insets.bottom
  const sectionGap = availableHeight < 680 ? 8 : 16
  const headerHeight = Math.min(180, Math.max(100, 100 + (availableHeight - 548) * 0.45))
  const save = () => {
    Keyboard.dismiss()
    const draft = { name: name.trim(), days, start, end, apps, reminder }
    const problem = validatePlan(draft)
    if (problem) { setError(problem); return }
    onSave(draft)
  }
  return <View style={{ flex: 1 }} onLayout={event => setViewportHeight(event.nativeEvent.layout.height)}><Page
    theme={theme}
    compact
    header={<Header theme={theme} compact minimumHeight={headerHeight} particles title="Nieuw plan" onBack={onBack}/>}
    contentStyle={{ gap: sectionGap, justifyContent: 'space-between' }}
    footer={<>
      <View style={styles.errorSpace}>{error !== '' && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.error, { color: theme.error }]}>{error}</Text>}</View>
      <Button theme={theme} title="Plan opslaan" onPress={save}/>
    </>}
  >
    <Field theme={theme} compact label="Naam van je plan" placeholder="Bijvoorbeeld Avondrust" value={name} onChangeText={value => { setName(value); setError('') }} maxLength={80} returnKeyType="done" onSubmitEditing={() => Keyboard.dismiss()}/>
    <View>
      <Text style={[ui.label, styles.label, { color: theme.ink }]}>Dagen</Text>
      <View style={styles.days}>{weekdays.map(item => {
        const selected = days.includes(item.day)
        return <Pressable key={item.day} accessibilityRole="checkbox" accessibilityLabel={item.label} accessibilityState={{ checked: selected }} onPress={() => { setDays(current => current.includes(item.day) ? current.filter(day => day !== item.day) : [...current, item.day]); setError('') }} style={({ pressed }) => [styles.day, { backgroundColor: selected ? theme.primary : 'transparent', borderColor: theme.border, opacity: pressed ? 0.7 : 1 }]}>
          <Text style={{ color: selected ? theme.primaryText : theme.ink, fontSize: 14, fontWeight: '700', textAlign: 'center' }}>{item.label}</Text>
        </Pressable>
      })}</View>
    </View>
    <View>
      <Text style={[ui.label, styles.label, { color: theme.ink }]}>Tijd</Text>
      <View style={styles.times}>
        <View style={styles.time}><TimeField theme={theme} label="Van" value={start} onChange={value => { setStart(value); setError('') }}/></View>
        <View style={styles.time}><TimeField theme={theme} label="Tot" value={end} onChange={value => { setEnd(value); setError('') }}/></View>
      </View>
    </View>
    <AppSelectionField theme={theme} value={apps} onChange={setApps}/>
    <View style={[styles.reminder, { borderColor: theme.divider, backgroundColor: theme.card }]}>
      <Toggle theme={theme} compact label="Herinner me 30 minuten vooraf" value={reminder} onChange={setReminder}/>
    </View>
  </Page></View>
}

const styles = StyleSheet.create({
  label: { marginBottom: 4 },
  days: { flexDirection: 'row', gap: 4 },
  day: { flex: 1, minHeight: 44, borderWidth: 1.5, borderRadius: 16, paddingHorizontal: 2, paddingVertical: 10, alignItems: 'center', justifyContent: 'center' },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  time: { flex: 1, minWidth: 120 },
  reminder: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 14 },
  errorSpace: { minHeight: 32, marginBottom: 4, justifyContent: 'center' },
  error: { fontSize: 13, lineHeight: 16 },
})
