import React from 'react'
import { StyleSheet, Text, View } from 'react-native'

export function FieldError({ message, reserveText, color, compact = false }: { message?: string; reserveText: string; color: string; compact?: boolean }) {
  return <View pointerEvents="none" style={[styles.slot, compact && styles.compactSlot]}>
    <Text accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.text, { opacity: 0 }]}>{reserveText}</Text>
    {message && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.text, styles.message, { color }]}>{message}</Text>}
  </View>
}

const styles = StyleSheet.create({
  slot: { marginTop: 2 },
  compactSlot: { marginTop: 0 },
  text: { fontSize: 12, lineHeight: 16 },
  message: { position: 'absolute', top: 0, left: 0, right: 0 },
})
