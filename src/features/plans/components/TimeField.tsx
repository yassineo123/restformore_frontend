import React, { useState } from 'react'
import { Keyboard, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import { Button, ui } from '../../../shared/components/AppUI'
import type { AppTheme } from '../../../shared/theme/appTheme'

function dateFromTime(value: string) {
  const [hours, minutes] = value.split(':').map(Number)
  // Use a fixed date so today's daylight-saving transition cannot change the chosen time.
  return new Date(2000, 0, 1, hours, minutes)
}

function formatTime(date: Date) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

export function TimeField({ theme, label, value, onChange }: { theme: AppTheme; label: string; value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false)
  const [selection, setSelection] = useState(() => dateFromTime(value))

  const showPicker = () => {
    Keyboard.dismiss()
    const date = dateFromTime(value)
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: date,
        mode: 'time',
        is24Hour: true,
        positiveButton: { label: 'Kiezen' },
        negativeButton: { label: 'Annuleren' },
        onValueChange: (_, selected) => onChange(formatTime(selected)),
      })
    } else {
      setSelection(date)
      setOpen(true)
    }
  }

  return <>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      accessibilityHint="Opent de tijdkiezer"
      onPress={showPicker}
      style={({ pressed }) => [styles.field, { backgroundColor: theme.card, borderColor: theme.divider, opacity: pressed ? 0.7 : 1 }]}
    >
      <Text style={{ color: theme.muted, fontSize: 14 }}>{label}</Text>
      <Text style={{ color: theme.ink, fontSize: 15, fontWeight: '700' }}>{value}</Text>
    </Pressable>
    {Platform.OS === 'ios' && open && <Modal transparent onRequestClose={() => setOpen(false)}>
      <View style={styles.overlay}>
        <View accessibilityViewIsModal style={[styles.dialog, { backgroundColor: theme.card }]}>
          <Text accessibilityRole="header" style={[ui.heading, { color: theme.ink }]}>{label === 'Van' ? 'Begintijd' : 'Eindtijd'}</Text>
          <DateTimePicker
            accessibilityLabel={label}
            value={selection}
            mode="time"
            display="spinner"
            locale="nl-NL"
            themeVariant={theme.dark ? 'dark' : 'light'}
            textColor={theme.ink}
            onValueChange={(_, selected) => setSelection(selected)}
            style={styles.picker}
          />
          <View style={styles.actions}>
            <Button theme={theme} title="Annuleren" secondary onPress={() => setOpen(false)}/>
            <Button theme={theme} title="Kiezen" onPress={() => { onChange(formatTime(selection)); setOpen(false) }}/>
          </View>
        </View>
      </View>
    </Modal>}
  </>
}

const styles = StyleSheet.create({
  field: { minHeight: 44, borderWidth: 1, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  overlay: { flex: 1, backgroundColor: '#00000080', alignItems: 'center', justifyContent: 'center', padding: 24 },
  dialog: { width: '100%', maxWidth: 360, borderRadius: 24, padding: 20 },
  picker: { width: '100%' },
  actions: { gap: 12 },
})
