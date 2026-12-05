import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import type { Theme } from '../../../shared/theme/colors'

export type AuthMessage = { kind: 'error' | 'info'; text: string }

export function AuthFeedback({ message, onDismiss, theme, compact = false }: { message: AuthMessage | null; onDismiss: () => void; theme: Theme; compact?: boolean }) {
  if (!message) return null
  const error = message.kind === 'error'
  const color = error ? theme.error : theme.ink
  return <View style={[styles.slot, compact && styles.compactSlot]}>
    <View style={[styles.box, compact && styles.compactBox, { backgroundColor: error ? '#FCE2E5' : '#F6E0CD', borderColor: error ? '#E8B4BA' : theme.border }]}>
      <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.text, compact && styles.compactText, { color }]}>{message.text}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Melding sluiten" onPress={onDismiss} style={styles.close}>
        <Svg width={20} height={20} viewBox="0 0 24 24"><Path d="m6 6 12 12M18 6 6 18" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round"/></Svg>
      </Pressable>
    </View>
  </View>
}

const styles = StyleSheet.create({
  slot: { marginBottom: 8 },
  compactSlot: { marginBottom: 4 },
  box: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, paddingLeft: 12, paddingRight: 4, borderWidth: 1, borderRadius: 6 },
  compactBox: { minHeight: 46, paddingVertical: 0 },
  text: { flex: 1, fontSize: 13, lineHeight: 18 },
  compactText: { fontSize: 12, lineHeight: 16 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
})
