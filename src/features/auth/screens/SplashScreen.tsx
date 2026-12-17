import React from 'react'
import { ActivityIndicator, Image, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useMotionEnabled } from '../../../shared/hooks/useMotionEnabled'
import { colors } from '../../../shared/theme/colors'

export function SplashScreen() {
  const insets = useSafeAreaInsets()
  const { width, height } = useWindowDimensions()
  const motionEnabled = useMotionEnabled()
  const logoSize = Math.min(220, width - 64, height * 0.4)

  return <View style={styles.root}>
    <StatusBar barStyle="dark-content"/>
    <Image source={require('../../../assets/images/app-icon.png')} accessibilityLabel="RFM – Sleep & Recharge" resizeMode="contain" style={{ width: logoSize, height: logoSize }}/>
    <View accessible accessibilityRole="progressbar" accessibilityLabel="RestForMore wordt geladen" accessibilityState={{ busy: true }} style={[styles.loading, { marginTop: logoSize / 2 + 20 }]}>
      <ActivityIndicator color={colors.light.ink} size="small" animating={motionEnabled} hidesWhenStopped={false}/>
      <Text style={styles.loadingText}>Even tot rust komen…</Text>
    </View>
    <Text style={[styles.caption, { bottom: Math.max(insets.bottom, 24) + 12 }]}>RestForMore</Text>
  </View>
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  loading: { position: 'absolute', top: '50%', left: 24, right: 24, alignItems: 'center', gap: 12 },
  loadingText: { color: colors.light.muted, fontSize: 14, textAlign: 'center' },
  caption: { position: 'absolute', left: 24, right: 24, color: colors.light.muted, fontSize: 12, letterSpacing: 1.5, textAlign: 'center' },
})
