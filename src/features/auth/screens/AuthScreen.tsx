import React, { useRef, useState } from 'react'
import { Dimensions, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle, Path } from 'react-native-svg'
import { Landscape } from '../components/Landscape'
import { PrimaryButton } from '../components/PrimaryButton'
import type { Theme } from '../../../shared/theme/colors'

type Props = { mode: 'login' | 'register'; theme: Theme; onBack: () => void; onSwitch: () => void }

const fieldScrollMargin = 12

function FieldError({ message, visible, color, alternateMessage, compact = false }: { message: string; visible: boolean; color: string; alternateMessage?: string; compact?: boolean }) {
  const showMessage = visible && !alternateMessage

  return <View style={[styles.errorSpace, compact && styles.compactErrorSpace]}>
    <Text
      accessibilityRole={showMessage ? 'alert' : undefined}
      accessibilityElementsHidden={!showMessage}
      importantForAccessibility={showMessage ? 'auto' : 'no-hide-descendants'}
      style={[styles.error, { color }, !showMessage && styles.hiddenError]}
    >
      {message}
    </Text>
    {visible && alternateMessage && <Text accessibilityRole="alert" style={[styles.error, styles.alternateError, { color }]}>{alternateMessage}</Text>}
  </View>
}

export function AuthScreen({ mode, theme, onBack, onSwitch }: Props) {
  const register = mode === 'register'
  const usesNativeKeyboardInsets = Platform.OS === 'ios'
  const insets = useSafeAreaInsets()
  const { fontScale } = useWindowDimensions()
  const screenHeight = Dimensions.get('screen').height
  const registerFieldHeight = screenHeight < 600 ? 52 : screenHeight < 740 ? 56 : 64
  const heroHeight = register
    ? Math.max(Math.min(screenHeight * 0.29, 250), insets.top + 80 + 64 * fontScale)
    : Math.max(220, Math.min(screenHeight * 0.39, 340), insets.top + 140 * fontScale)
  const labelStyle = [styles.label, register && styles.registerLabel, { color: theme.ink }]
  const passwordLabelStyle = [labelStyle, styles.passwordLabel, register && styles.registerPasswordLabel]
  const inputBoxStyle = [styles.inputBox, register && { minHeight: registerFieldHeight }, { backgroundColor: theme.card }]
  const inputStyle = [styles.input, register && styles.registerInput, register && { minHeight: registerFieldHeight - 2 }, { color: theme.ink }]
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [visible, setVisible] = useState(false)
  const [confirmationVisible, setConfirmationVisible] = useState(false)
  const [showErrors, setShowErrors] = useState({ email: false, password: false, confirmation: false })
  const [notice, setNotice] = useState('')
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null)
  const viewportHeight = useRef(0)
  const scrollOffset = useRef(0)
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null)
  const confirmationRef = useRef<React.ComponentRef<typeof TextInput>>(null)
  const emailInvalid = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  const passwordInvalid = register ? password.length < 8 : !password
  const confirmationInvalid = register && (!confirmation || confirmation !== password)
  const showEmailError = showErrors.email && emailInvalid
  const showPasswordError = showErrors.password && passwordInvalid
  const showConfirmationError = showErrors.confirmation && confirmationInvalid
  const dismissFieldError = (field: keyof typeof showErrors) => {
    setShowErrors(current => current[field] ? { ...current, [field]: false } : current)
  }
  const revealFocusedField = (animated: boolean) => {
    const scrollView = scrollRef.current
    const content = scrollView?.getInnerViewRef()
    const input = TextInput.State.currentlyFocusedInput()
    if (!scrollView || !content || !input || viewportHeight.current <= 0) return

    input.measureLayout(content, (_left, top, _width, inputHeight) => {
      if (scrollRef.current !== scrollView || TextInput.State.currentlyFocusedInput() !== input) return

      const visibleTop = scrollOffset.current
      const keyboard = usesNativeKeyboardInsets ? Keyboard.metrics() : undefined
      const visibleHeight = keyboard && keyboard.height > 0 && keyboard.screenY > 0
        ? Math.min(viewportHeight.current, keyboard.screenY)
        : viewportHeight.current
      const visibleBottom = visibleTop + visibleHeight
      const fieldBottom = top + inputHeight
      if (fieldBottom + fieldScrollMargin > visibleBottom) {
        scrollView.scrollTo({ y: fieldBottom + fieldScrollMargin - visibleHeight, animated })
      } else if (top - fieldScrollMargin < visibleTop) {
        scrollView.scrollTo({ y: Math.max(0, top - fieldScrollMargin), animated })
      }
    })
  }
  const handleScrollLayout = ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    const viewportShrank = layout.height < viewportHeight.current
    viewportHeight.current = layout.height
    if (viewportShrank) revealFocusedField(false)
  }
  const focusField = (field: keyof typeof showErrors) => {
    dismissFieldError(field)
    if (!usesNativeKeyboardInsets || Keyboard.isVisible()) revealFocusedField(true)
  }
  const submit = () => {
    setShowErrors({ email: true, password: true, confirmation: true })
    if (emailInvalid || passwordInvalid || confirmationInvalid) {
      setNotice('')
      return
    }
    setNotice(register ? 'Registreren is nog niet beschikbaar. Er is nog geen accountdienst gekoppeld.' : 'Inloggen is nog niet beschikbaar. Er is nog geen accountdienst gekoppeld.')
  }
  return <KeyboardAvoidingView style={[styles.root, { backgroundColor: theme.surface }]} behavior="padding" enabled={!usesNativeKeyboardInsets}>
    <StatusBar barStyle="dark-content"/>
    <ScrollView
      ref={scrollRef}
      onLayout={handleScrollLayout}
      onScroll={event => { scrollOffset.current = event.nativeEvent.contentOffset.y }}
      scrollEventThrottle={16}
      automaticallyAdjustKeyboardInsets={usesNativeKeyboardInsets}
      onKeyboardDidShow={usesNativeKeyboardInsets ? () => revealFocusedField(false) : undefined}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ flexGrow: 1, minHeight: '100%' }}
      removeClippedSubviews={false}
      bounces={false}
    >
      <View style={[styles.hero, { height: heroHeight, paddingTop: insets.top + (register ? 6 : 14) }]}><Landscape theme={theme} sunrise={register}/><View style={styles.heroText}>
        <Pressable accessibilityRole="button" accessibilityLabel="Terug naar welkom" onPress={onBack} style={[styles.back, register && styles.registerBack, { backgroundColor: '#FFFFFF99' }]}><Svg width={22} height={22} viewBox="0 0 24 24"><Path d="M15 4 7 12l8 8" stroke={theme.ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none"/></Svg></Pressable>
        <Text style={[styles.title, { color: theme.ink }]}>{register ? 'Registreren' : 'Login'}</Text><Text style={[styles.subtitle, register && styles.registerSubtitle, { color: theme.ink }]}>{register ? 'Maak een account aan.' : 'Welkom terug.'}</Text>
      </View></View>
      <View style={[styles.sheet, register && styles.registerSheet, { backgroundColor: theme.surface, paddingBottom: Math.max(insets.bottom, register ? 8 : 24) }]}>
        <View>
        <Text style={labelStyle}>E-mailadres</Text>
        <View style={[inputBoxStyle, { borderColor: showEmailError ? theme.error : theme.border }]}>
          <TextInput
            accessibilityLabel="E-mailadres"
            onFocus={() => focusField('email')}
            onPressIn={() => dismissFieldError('email')}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            keyboardType="email-address"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            value={email}
            onChangeText={value => { setEmail(value); setNotice('') }}
            placeholder="naam@email.nl"
            placeholderTextColor={theme.muted}
            style={inputStyle}
          />
        </View>
        <FieldError message="Vul een geldig e-mailadres in." visible={showEmailError} color={theme.error} compact={register}/>
        </View>
        <View>
        <Text style={passwordLabelStyle}>Wachtwoord</Text>
        <View style={[inputBoxStyle, { borderColor: showPasswordError ? theme.error : theme.border }]}>
          <TextInput
            ref={passwordRef}
            accessibilityLabel="Wachtwoord"
            onFocus={() => focusField('password')}
            onPressIn={() => dismissFieldError('password')}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete={register ? 'new-password' : 'current-password'}
            secureTextEntry={!visible}
            returnKeyType={register ? 'next' : 'done'}
            onSubmitEditing={() => register ? confirmationRef.current?.focus() : submit()}
            value={password}
            onChangeText={value => { setPassword(value); setNotice('') }}
            placeholder={register ? 'Minimaal 8 tekens' : 'Je wachtwoord'}
            placeholderTextColor={theme.muted}
            style={inputStyle}
          />
          <Pressable accessibilityRole="button" accessibilityLabel={visible ? 'Verberg wachtwoord' : 'Toon wachtwoord'} onPress={() => setVisible(!visible)} hitSlop={12} style={styles.eye}><Svg width={23} height={23} viewBox="0 0 24 24"><Path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" stroke={theme.muted} strokeWidth={1.8} fill="none"/><Circle cx={12} cy={12} r={2.6} stroke={theme.muted} strokeWidth={1.8} fill="none"/>{visible && <Path d="M4 4l16 16" stroke={theme.muted} strokeWidth={1.8}/>}</Svg></Pressable>
        </View>
        <FieldError message={register ? 'Gebruik minimaal 8 tekens.' : 'Vul je wachtwoord in.'} visible={showPasswordError} color={theme.error} compact={register}/>
        </View>
        {register && <View><Text style={passwordLabelStyle}>Herhaal wachtwoord</Text>
          <View style={[inputBoxStyle, { borderColor: showConfirmationError ? theme.error : theme.border }]}>
            <TextInput
              ref={confirmationRef}
              accessibilityLabel="Herhaal wachtwoord"
              onFocus={() => focusField('confirmation')}
              onPressIn={() => dismissFieldError('confirmation')}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              secureTextEntry={!confirmationVisible}
              returnKeyType="done"
              onSubmitEditing={submit}
              value={confirmation}
              onChangeText={value => { setConfirmation(value); setNotice('') }}
              placeholder="Herhaal je wachtwoord"
              placeholderTextColor={theme.muted}
              style={inputStyle}
            />
            <Pressable accessibilityRole="button" accessibilityLabel={confirmationVisible ? 'Verberg herhaald wachtwoord' : 'Toon herhaald wachtwoord'} onPress={() => setConfirmationVisible(!confirmationVisible)} hitSlop={12} style={styles.eye}><Svg width={23} height={23} viewBox="0 0 24 24"><Path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" stroke={theme.muted} strokeWidth={1.8} fill="none"/><Circle cx={12} cy={12} r={2.6} stroke={theme.muted} strokeWidth={1.8} fill="none"/>{confirmationVisible && <Path d="M4 4l16 16" stroke={theme.muted} strokeWidth={1.8}/>}</Svg></Pressable>
          </View>
          <FieldError
            message="De wachtwoorden komen niet overeen."
            visible={showConfirmationError}
            color={theme.error}
            alternateMessage={confirmation ? undefined : 'Herhaal je wachtwoord.'}
            compact
          />
        </View>}
        <View>
        {!register && <Pressable accessibilityRole="button" onPress={() => setNotice('Wachtwoord herstellen is nog niet beschikbaar.')} style={styles.forgot}><Text style={[styles.forgotText, { color: theme.ink }]}>Wachtwoord vergeten?</Text></Pressable>}
        {notice !== '' && <Text accessibilityRole="alert" style={[styles.notice, { color: theme.ink, backgroundColor: '#F6E0CD' }]}>{notice}</Text>}
        <View style={{ marginTop: register ? 8 : 18 }}><PrimaryButton title="Verder" theme={theme} onPress={submit}/></View>
        <Pressable accessibilityRole="button" onPress={onSwitch} style={[styles.switch, register && styles.registerSwitch]}><Text style={{ color: theme.muted, textAlign: 'center', fontSize: 14 }}>{register ? 'Heb je al een account? ' : 'Nog geen account? '}<Text style={{ color: theme.ink, fontWeight: '700' }}>{register ? 'Log in' : 'Registreer'}</Text></Text></Pressable>
        </View>
      </View>
    </ScrollView>
  </KeyboardAvoidingView>
}
const styles = StyleSheet.create({
  root: { flex: 1 },
  hero: { overflow: 'hidden' },
  heroText: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 30 }, back: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: 20 }, title: { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontSize: 32 }, subtitle: { fontSize: 14, marginTop: 7 },
  sheet: { zIndex: 1, flexGrow: 1, width: '100%', maxWidth: 620, alignSelf: 'center', marginTop: -20, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 22, paddingTop: 30 },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 8 }, passwordLabel: { marginTop: 6 }, inputBox: { minHeight: 56, borderRadius: 20, borderWidth: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 19 }, input: { flex: 1, fontSize: 15, paddingVertical: 14 }, eye: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  errorSpace: { marginTop: 6 },
  compactErrorSpace: { marginTop: 2 },
  error: { fontSize: 12 },
  hiddenError: { opacity: 0 },
  alternateError: { position: 'absolute', top: 0, left: 0, right: 0 },
  forgot: { alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center' }, forgotText: { fontSize: 12, fontWeight: '700' }, notice: { padding: 12, borderRadius: 12, marginTop: 18, lineHeight: 19, fontSize: 13 }, switch: { paddingVertical: 32 },
  registerBack: { marginBottom: 6 },
  registerSubtitle: { marginTop: 4 },
  registerSheet: { paddingTop: 16, justifyContent: 'space-between' },
  registerLabel: { fontSize: 14, marginBottom: 6 },
  registerPasswordLabel: { marginTop: 4 },
  registerInput: { fontSize: 16, paddingVertical: 12 },
  registerSwitch: { minHeight: 44, paddingVertical: 6, justifyContent: 'center' },
})
