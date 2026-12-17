import React, { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Button, Card, Header, MenuRow, Notice, Page, Toggle, ui } from '../../../shared/components/AppUI'
import { appSelectionLabel } from '../../../shared/models/deviceApps'
import { AppSelectionField } from '../../plans/components/AppSelectionField'
import type { Appearance, AppColorScheme, AppTheme } from '../../../shared/theme/appTheme'

export function SettingsScreen({ theme, appearance, colorScheme, onAppearance, notifications, onNotifications, selectedApps, onApps, onBack, onExit, onStartTour }: { theme: AppTheme; appearance: Appearance; colorScheme: AppColorScheme; onAppearance: (value: Appearance) => void; notifications: boolean; onNotifications: (value: boolean) => void; selectedApps: string[]; onApps: (apps: string[]) => void; onBack: () => void; onExit: () => void; onStartTour: () => void }) {
  const [notice, setNotice] = useState('')
  const [showApps, setShowApps] = useState(false)

  return <Page theme={theme} header={<Header theme={theme} particles title="Instellingen" onBack={onBack}/>}>
    <Text style={[ui.label, { color: theme.muted, marginLeft: 8 }]}>DIGITALE BALANS</Text>
    <Card theme={theme}><MenuRow theme={theme} title="Geblokkeerde apps" value={appSelectionLabel(selectedApps)} onPress={() => setShowApps(!showApps)}/><MenuRow theme={theme} title="NFC-pasje" value="Niet gekoppeld" onPress={() => setNotice('Een NFC-pasje koppelen is nog niet beschikbaar.')}/><Toggle theme={theme} label="Meldingen" value={notifications} onChange={onNotifications} subtitle="Toon de voorbeeldmeldingen in de app"/><MenuRow theme={theme} title="Noodtoegang" value="Uit" onPress={() => setNotice('Noodtoegang is nog niet beschikbaar. Er worden momenteel geen apps geblokkeerd.')} last/></Card>
    {showApps && <Card theme={theme} style={{ marginTop: 14, paddingVertical: 16 }}><Text style={[ui.body, { color: theme.muted, marginBottom: 12 }]}>Kies de standaardselectie voor nieuwe plannen. Apps worden nog niet daadwerkelijk geblokkeerd.</Text><AppSelectionField theme={theme} value={selectedApps} onChange={onApps}/></Card>}
    <Text style={[ui.label, { color: theme.muted, marginLeft: 8, marginTop: 28 }]}>VOORKEUREN</Text>
    <Card theme={theme}><Toggle theme={theme} label="Dag/nacht cyclus" value={appearance === 'system'} onChange={value => onAppearance(value ? 'system' : colorScheme)} subtitle="Volgt automatisch de apparaatinstelling"/>
      <View style={{ paddingVertical: 12, borderTopWidth: 1, borderBottomWidth: 1, borderColor: theme.divider }}><Text style={{ color: theme.muted, fontSize: 12, marginBottom: 8 }}>Vaste modus{appearance === 'system' ? ' (cyclus staat aan)' : ''}</Text><View style={ui.row}><View style={{ flex: 1 }}><Button theme={theme} title="Dag" secondary={appearance !== 'light'} onPress={() => onAppearance('light')}/></View><View style={{ flex: 1 }}><Button theme={theme} title="Nacht" secondary={appearance !== 'dark'} onPress={() => onAppearance('dark')}/></View></View></View>
      <MenuRow theme={theme} title="Taal" value="Nederlands" onPress={() => setNotice('De app is op dit moment beschikbaar in het Nederlands.')} last/>
    </Card>
    <Text style={[ui.label, { color: theme.muted, marginLeft: 8, marginTop: 28 }]}>WEGWIJS IN RFM</Text>
    <Card theme={theme} style={{ paddingVertical: 18 }}>
      <Text style={[ui.body, { color: theme.muted, marginBottom: 14 }]}>Bekijk de introductie en de uitleg van alle vier de hoofdschermen nog een keer.</Text>
      <Button theme={theme} title="Uitleg opnieuw starten" onPress={onStartTour}/>
    </Card>
    {notice !== '' && <Notice theme={theme}>{notice}</Notice>}
    <View style={ui.spacer}/><Pressable accessibilityRole="button" onPress={onExit} style={{ minHeight: 48, padding: 12, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: theme.ink, fontSize: 15, fontWeight: '700' }}>Terug naar welkom</Text></Pressable>
  </Page>
}
