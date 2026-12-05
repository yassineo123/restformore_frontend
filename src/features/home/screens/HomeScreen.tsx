import React, { useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Bell, CalendarDays, ChevronLeft, CirclePlus, House, UserRound, X } from 'lucide-react-native'
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg'

const ink = '#55361C'
const surface = '#FBF4EC'

export function HomeScreen({ onBack }: { onBack: () => void }) {
  const insets = useSafeAreaInsets()
  const { height } = useWindowDimensions()
  const [plans, setPlans] = useState<string[]>([])
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState('')
  const [showNotice, setShowNotice] = useState(true)
  const addPlan = () => {
    const plan = draft.trim()
    if (!plan) return
    setPlans(current => [...current, plan])
    setDraft('')
    setAdding(false)
  }
  return <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <StatusBar barStyle="dark-content"/>
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <View style={[styles.hero, { height: Math.max(220, Math.min(height * 0.52, 466)) }]}>
        <Svg width="100%" height="100%" viewBox="0 0 403 466" preserveAspectRatio="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Defs><LinearGradient id="homeSky" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#F7DDBD"/><Stop offset="0.55" stopColor="#F2B98F"/><Stop offset="1" stopColor="#E9A28C"/></LinearGradient></Defs>
          <Rect width={403} height={466} fill="url(#homeSky)"/>
          <Path d="M-40 438C-53 386 65 300 227 247S451 194 552 246C569 298 451 383 289 436S-23 490-40 438Z" fill="#fff" opacity={0.22}/>
          <Path d="M-139 491c-8-39 102-96 248-127s269-24 277 15-102 96-247 127-270 24-278-15Z" fill="#fff" opacity={0.14}/>
        </Svg>
        <Pressable accessibilityRole="button" accessibilityLabel="Terug naar welkom" onPress={onBack} style={({ pressed }) => [styles.back, { top: insets.top + 12, left: insets.left + 20, opacity: pressed ? 0.7 : 1 }]}><ChevronLeft size={26} color={ink}/></Pressable>
      </View>
      <View style={styles.sheet}><View style={styles.content}>
        <View style={styles.card}>
          <View style={styles.cardHeading}><Text accessibilityRole="header" style={styles.title}>Mijn plannen</Text><Pressable accessibilityRole="button" accessibilityLabel={adding ? 'Plan toevoegen sluiten' : 'Plan toevoegen'} onPress={() => setAdding(!adding)} style={styles.addButton}>{adding ? <X size={22} color={ink} strokeWidth={1.8}/> : <CirclePlus size={22} color={ink} strokeWidth={1.8}/>}</Pressable></View>
          {adding && <View style={styles.form}><TextInput accessibilityLabel="Nieuw plan" placeholder="Wat wil je doen?" placeholderTextColor="#795A43" value={draft} onChangeText={setDraft} onSubmitEditing={addPlan} returnKeyType="done" maxLength={100} style={styles.input}/><Pressable accessibilityRole="button" onPress={addPlan} style={styles.save}><Text style={styles.saveText}>Toevoegen</Text></Pressable></View>}
          {plans.length === 0 ? <Text style={styles.empty}>Nog geen plannen. Voeg iets toe voor jezelf.</Text> : plans.map((plan, index) => <View key={`${index}-${plan}`} style={styles.plan}><Text style={styles.planText}>{plan}</Text><Pressable accessibilityRole="button" accessibilityLabel={`Verwijder plan ${plan}`} onPress={() => setPlans(current => current.filter((_, i) => i !== index))} style={styles.remove}><X size={22} color={ink} strokeWidth={1.8}/></Pressable></View>)}
        </View>
        {showNotice && <View style={[styles.notice, { justifyContent: 'flex-end' }]}><Pressable accessibilityRole="button" accessibilityLabel="Melding sluiten" onPress={() => setShowNotice(false)} style={styles.remove}><X size={22} color={ink} strokeWidth={1.8}/></Pressable></View>}
      </View></View>
    </ScrollView>
    <View style={[styles.navigation, { paddingBottom: Math.max(insets.bottom, 8) }]}><View style={styles.navInner}>
      {([{ name: 'home', label: 'Thuis', icon: House }, { name: 'calendar', label: 'Routine', icon: CalendarDays }, { name: 'notifications', label: 'Notificaties', icon: Bell }, { name: 'profile', label: 'Profiel', icon: UserRound }] as const).map(item => <View key={item.name} accessible accessibilityRole="tab" accessibilityLabel={item.name === 'home' ? item.label : `${item.label}, nog niet beschikbaar`} accessibilityState={{ selected: item.name === 'home', disabled: item.name !== 'home' }} style={styles.navItem}><View style={[styles.iconWrap, item.name === 'home' && styles.activeIcon]}><item.icon size={27} color={ink} strokeWidth={1.8}/></View><Text style={[styles.navText, item.name === 'home' && styles.activeText]}>{item.label}</Text></View>)}
    </View></View>
  </KeyboardAvoidingView>
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: surface }, scroll: { flexGrow: 1 }, hero: { width: '100%', overflow: 'hidden' }, back: { position: 'absolute', width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFFFFF99', alignItems: 'center', justifyContent: 'center' },
  sheet: { flexGrow: 1, marginTop: -16, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: surface, paddingHorizontal: 20, paddingTop: 13, paddingBottom: 18 },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center' }, card: { backgroundColor: '#fff', borderColor: '#E9DCCB', borderWidth: 1, borderRadius: 26, minHeight: 224, paddingHorizontal: 18, paddingTop: 8, paddingBottom: 18 }, cardHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, title: { color: ink, fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontSize: 21, flexShrink: 1 }, addButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }, empty: { color: '#795A43', fontSize: 14, lineHeight: 21, marginTop: 20 }, form: { gap: 8, marginTop: 8 }, input: { borderWidth: 1, borderColor: '#AD8668', borderRadius: 12, color: ink, fontSize: 16, paddingHorizontal: 12, minHeight: 48 }, save: { alignSelf: 'flex-start', minHeight: 44, borderRadius: 22, backgroundColor: ink, paddingHorizontal: 18, justifyContent: 'center' }, saveText: { color: '#fff', fontWeight: '700' }, plan: { minHeight: 56, borderBottomWidth: 1, borderBottomColor: '#F1E8DE', flexDirection: 'row', alignItems: 'center' }, planText: { color: ink, fontSize: 16, lineHeight: 22, flex: 1 }, remove: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }, notice: { marginTop: 14, backgroundColor: '#F7DDBD', borderRadius: 24, minHeight: 58, flexDirection: 'row', alignItems: 'center', paddingLeft: 18, paddingRight: 4 }, noticeText: { flex: 1, color: ink, fontWeight: '700', fontSize: 14, lineHeight: 20 }, navigation: { backgroundColor: surface, borderTopWidth: 1, borderTopColor: '#E9DCCB' }, navInner: { maxWidth: 560, width: '100%', alignSelf: 'center', flexDirection: 'row', justifyContent: 'space-around' }, navItem: { flex: 1, minHeight: 72, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }, iconWrap: { width: 44, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20 }, activeIcon: { backgroundColor: '#F7E6D4' }, navText: { color: '#6B4B34', fontSize: 11, textAlign: 'center', marginTop: 2 }, activeText: { color: ink, fontWeight: '700' },
})
