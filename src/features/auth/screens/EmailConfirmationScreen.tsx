import React, { useEffect, useRef } from 'react'
import { Animated, Easing, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Path } from 'react-native-svg'
import { PrimaryButton } from '../components/PrimaryButton'
import type { Theme } from '../../../shared/theme/colors'

type Props = {
  theme: Theme
  email: string
  onLogin: () => void
  onBack: () => void
}

export function EmailConfirmationScreen({ theme, email, onLogin, onBack }: Props) {
  const insets = useSafeAreaInsets()
  const iconScale = useRef(new Animated.Value(0.65)).current
  const iconOpacity = useRef(new Animated.Value(0)).current

  useEffect(() => {
    const animation = Animated.parallel([
      Animated.spring(iconScale, { toValue: 1, friction: 7, tension: 55, useNativeDriver: true }),
      Animated.timing(iconOpacity, { toValue: 1, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ])
    animation.start()
    return () => animation.stop()
  }, [iconOpacity, iconScale])

  return <View style={[styles.root, { backgroundColor: theme.surface }]}>
    <StatusBar barStyle="dark-content" />
    <ScrollView contentContainerStyle={[styles.scrollContent, { paddingTop: Math.max(insets.top, 16), paddingBottom: Math.max(insets.bottom, 20) }]} showsVerticalScrollIndicator={false}>
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.ridgeFront }]}>
        <Animated.View accessibilityLabel="Registratie gelukt" style={[styles.icon, { backgroundColor: theme.primary, opacity: iconOpacity, transform: [{ scale: iconScale }] }]}>
          <Svg width={46} height={46} viewBox="0 0 48 48">
            <Path d="m12 25 8 8 16-18" stroke={theme.primaryText} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </Svg>
        </Animated.View>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>Controleer je e-mail</Text>
        <Text style={[styles.body, { color: theme.muted }]}>We hebben een bevestigingsmail gestuurd naar</Text>
        <Text style={[styles.email, { color: theme.ink }]}>{email}</Text>
        <Text style={[styles.body, { color: theme.muted }]}>Open de e-mail en tik op de bevestigingslink om je account te activeren.</Text>
        <View style={styles.actions}>
          <PrimaryButton title="Terug naar inloggen" theme={theme} onPress={onLogin} />
          <Pressable accessibilityRole="button" accessibilityLabel="Terug naar welkom" onPress={onBack} style={styles.back}>
            <Text style={[styles.backText, { color: theme.ink }]}>Terug naar welkom</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  </View>
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingHorizontal: 10 },
  card: { flexGrow: 1, width: '100%', maxWidth: 440, alignSelf: 'center', borderRadius: 28, borderWidth: 1, paddingHorizontal: 24, paddingTop: 28, paddingBottom: 24, alignItems: 'center', justifyContent: 'flex-start' },
  icon: { width: 82, height: 82, borderRadius: 41, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  title: { fontSize: 26, lineHeight: 32, fontWeight: '700', textAlign: 'center', marginBottom: 14 },
  body: { maxWidth: 360, fontSize: 16, lineHeight: 24, textAlign: 'center' },
  email: { maxWidth: 360, fontSize: 16, lineHeight: 24, fontWeight: '700', textAlign: 'center', marginVertical: 4 },
  actions: { width: '100%', maxWidth: 300, marginTop: 30 },
  back: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  backText: { fontSize: 14, fontWeight: '700' },
})
