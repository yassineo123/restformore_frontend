import React, { useEffect, useRef, useState } from 'react'
import { Dimensions, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle, Path } from 'react-native-svg'
import { Landscape } from '../components/Landscape'
import { PrimaryButton } from '../components/PrimaryButton'
import { AuthFeedback, type AuthMessage } from '../components/AuthFeedback'
import { FieldError } from '../components/FieldError'
import { useFocusedFieldScroll } from '../hooks/useFocusedFieldScroll'
import type { AuthCredentials, AuthResult } from '../services/auth'
import type { Theme } from '../../../shared/theme/colors'

type Field = 'email' | 'password' | 'confirmation'
type FieldErrors = Partial<Record<Field, string>>
type Props = {
  mode: 'login' | 'register'
  theme: Theme
  onBack: () => void
  onSwitch: () => void
  onAuthenticate?: (credentials: AuthCredentials) => Promise<AuthResult>
}

function PasswordToggle({ visible, onToggle, theme, confirmation = false, disabled }: {
  visible: boolean; onToggle: () => void; theme: Theme; confirmation?: boolean; disabled: boolean
}) {
  const name = confirmation ? 'herhaald wachtwoord' : 'wachtwoord'
  return <Pressable accessibilityRole="button" accessibilityLabel={`${visible ? 'Verberg' : 'Toon'} ${name}`} onPress={onToggle} disabled={disabled} hitSlop={8} style={styles.eye}>
    <Svg width={23} height={23} viewBox="0 0 24 24">
      <Path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" stroke={theme.muted} strokeWidth={1.8} fill="none"/>
      <Circle cx={12} cy={12} r={2.6} stroke={theme.muted} strokeWidth={1.8} fill="none"/>
      {visible && <Path d="M4 4l16 16" stroke={theme.muted} strokeWidth={1.8}/>}
    </Svg>
  </Pressable>
}

export function AuthScreen({ mode, theme, onBack, onSwitch, onAuthenticate }: Props) {
  const register = mode === 'register'
  const insets = useSafeAreaInsets()
  // Gebruik de schermmaat, zodat het toetsenbord de veldhoogtes niet verandert.
  const availableHeight = Dimensions.get('screen').height - insets.top - insets.bottom
  const compact = availableHeight < 620
  const horizontalActions = availableHeight < 480
  const [values, setValues] = useState({ email: '', password: '', confirmation: '' })
  const [focusedField, setFocusedField] = useState<Field | null>(null)
  const [visible, setVisible] = useState(false)
  const [confirmationVisible, setConfirmationVisible] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [message, setMessage] = useState<AuthMessage | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const pending = useRef(false)
  const mounted = useRef(true)
  const emailRef = useRef<React.ComponentRef<typeof TextInput>>(null)
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null)
  const confirmationRef = useRef<React.ComponentRef<typeof TextInput>>(null)
  const focusedScroll = useFocusedFieldScroll()

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  const clearError = (field: Field) => setErrors(current => ({ ...current, [field]: undefined }))
  const change = (field: Field, value: string) => {
    setValues(current => ({ ...current, [field]: value }))
    clearError(field)
    // Een gewijzigde eerste invoer maakt ook de eerdere vergelijking ongeldig.
    if (field === 'password') clearError('confirmation')
    setMessage(null)
  }
  const focus = (field: Field) => {
    setFocusedField(field)
    clearError(field)
    const refs = { email: emailRef, password: passwordRef, confirmation: confirmationRef }
    focusedScroll.onFocus(refs[field].current)
  }
  const blur = (field: Field) => setFocusedField(current => current === field ? null : current)
  const showMessage = (feedback: AuthMessage) => {
    setMessage(feedback)
    Keyboard.dismiss()
    focusedScroll.scrollRef.current?.scrollTo({ y: 0, animated: true })
  }

  const submit = async () => {
    if (pending.current) return
    const invalid: FieldErrors = {}
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) invalid.email = 'Vul een geldig e-mailadres in.'
    if (register ? values.password.length < 8 : !values.password) invalid.password = register ? 'Gebruik minimaal 8 tekens.' : 'Vul je wachtwoord in.'
    if (register && (!values.confirmation || values.confirmation !== values.password)) {
      invalid.confirmation = values.confirmation ? 'De wachtwoorden komen niet overeen.' : 'Herhaal je wachtwoord.'
    }
    setErrors(invalid)
    if (Object.keys(invalid).length) {
      showMessage({ kind: 'error', text: 'Controleer de gemarkeerde velden.' })
      return
    }
    if (!onAuthenticate) {
      showMessage({ kind: 'info', text: 'Er is nog geen accountdienst gekoppeld.' })
      return
    }

    pending.current = true
    setSubmitting(true)
    setMessage(null)
    try {
      const result = await onAuthenticate({ mode, email: values.email.trim(), password: values.password })
      if (mounted.current && result.message) showMessage(result.message)
      else if (mounted.current && !result.ok) showMessage({ kind: 'error', text: register
        ? 'Registreren is niet gelukt. Controleer je gegevens.'
        : 'E-mailadres of wachtwoord is onjuist.' })
    } catch {
      if (mounted.current) showMessage({ kind: 'error', text: 'Verbinding maken is niet gelukt. Probeer het later opnieuw.' })
    } finally {
      if (mounted.current) { pending.current = false; setSubmitting(false) }
    }
  }

  return <KeyboardAvoidingView style={[styles.root, { backgroundColor: theme.skyBottom }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <StatusBar barStyle="dark-content"/>
    <View style={[styles.header, { paddingTop: insets.top + (compact ? 6 : 8), paddingBottom: compact ? 10 : 24 }]}>
      <Landscape theme={{ ...theme, ridgeFront: theme.skyBottom }} sunrise={register}/>
      <View style={styles.headerInner}>
        <View style={styles.headerBalance}/>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>{register ? 'Registreren' : 'Inloggen'}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Terug naar welkom" onPress={onBack} style={styles.back}>
          <Svg width={22} height={22} viewBox="0 0 24 24"><Path d="M15 4 7 12l8 8" stroke={theme.ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none"/></Svg>
        </Pressable>
      </View>
    </View>
    <ScrollView
      ref={focusedScroll.scrollRef}
      onLayout={focusedScroll.onLayout}
      onScroll={focusedScroll.onScroll}
      onContentSizeChange={focusedScroll.onContentSizeChange}
      scrollEventThrottle={16}
      removeClippedSubviews={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.cardContainer}
      showsVerticalScrollIndicator={false}
      bounces={false}
    >
      <View ref={focusedScroll.contentRef} collapsable={false} style={[styles.content, { backgroundColor: theme.surface }]}>
        <View style={[styles.sheet, compact && styles.compactSheet, { paddingBottom: Math.max(insets.bottom, compact ? 4 : 12) }]}>
          <AuthFeedback message={message} onDismiss={() => setMessage(null)} theme={theme} compact={compact}/>

          <Text style={[styles.label, compact && styles.compactLabel, { color: theme.ink }]}>E-mailadres</Text>
          <View style={[styles.inputBox, compact && styles.compactInputBox, { backgroundColor: theme.card, borderColor: errors.email ? theme.error : focusedField === 'email' ? theme.ink : theme.border }]}>
            <TextInput ref={emailRef} accessibilityLabel="E-mailadres" autoCapitalize="none" autoCorrect={false} autoComplete="email" keyboardType="email-address" underlineColorAndroid="transparent"
              editable={!submitting} returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => passwordRef.current?.focus()}
              onFocus={() => focus('email')} onBlur={() => blur('email')} value={values.email} onChangeText={value => change('email', value)}
              placeholder="naam@email.nl" placeholderTextColor={theme.muted} style={[styles.input, compact && styles.compactInput, { color: theme.ink }]}/>
          </View>
          <FieldError message={errors.email} reserveText="Vul een geldig e-mailadres in." color={theme.error} compact={compact}/>

          <Text style={[styles.label, styles.passwordLabel, compact && styles.compactLabel, compact && styles.compactFieldGap, { color: theme.ink }]}>Wachtwoord</Text>
          <View style={[styles.inputBox, compact && styles.compactInputBox, { backgroundColor: theme.card, borderColor: errors.password ? theme.error : focusedField === 'password' ? theme.ink : theme.border }]}>
            <TextInput ref={passwordRef} accessibilityLabel="Wachtwoord" autoCapitalize="none" autoCorrect={false} autoComplete={register ? 'new-password' : 'current-password'} underlineColorAndroid="transparent"
              editable={!submitting} secureTextEntry={!visible} returnKeyType={register ? 'next' : 'done'} submitBehavior={register ? 'submit' : 'blurAndSubmit'}
              onSubmitEditing={() => register ? confirmationRef.current?.focus() : void submit()} onFocus={() => focus('password')} onBlur={() => blur('password')}
              value={values.password} onChangeText={value => change('password', value)} placeholder={register ? 'Minimaal 8 tekens' : 'Je wachtwoord'}
              placeholderTextColor={theme.muted} style={[styles.input, compact && styles.compactInput, { color: theme.ink }]}/>
            <PasswordToggle visible={visible} onToggle={() => setVisible(!visible)} theme={theme} disabled={submitting}/>
          </View>
          <FieldError message={errors.password} reserveText={register ? 'Gebruik minimaal 8 tekens.' : 'Vul je wachtwoord in.'} color={theme.error} compact={compact}/>

          {register && <>
            <Text style={[styles.label, styles.passwordLabel, compact && styles.compactLabel, compact && styles.compactFieldGap, { color: theme.ink }]}>Herhaal wachtwoord</Text>
            <View style={[styles.inputBox, compact && styles.compactInputBox, { backgroundColor: theme.card, borderColor: errors.confirmation ? theme.error : focusedField === 'confirmation' ? theme.ink : theme.border }]}>
              <TextInput ref={confirmationRef} accessibilityLabel="Herhaal wachtwoord" autoCapitalize="none" autoCorrect={false} autoComplete="new-password" underlineColorAndroid="transparent"
                editable={!submitting} secureTextEntry={!confirmationVisible} returnKeyType="done" onSubmitEditing={() => void submit()}
                onFocus={() => focus('confirmation')} onBlur={() => blur('confirmation')} value={values.confirmation} onChangeText={value => change('confirmation', value)}
                placeholder="Herhaal je wachtwoord" placeholderTextColor={theme.muted} style={[styles.input, compact && styles.compactInput, { color: theme.ink }]}/>
              <PasswordToggle visible={confirmationVisible} onToggle={() => setConfirmationVisible(!confirmationVisible)} theme={theme} confirmation disabled={submitting}/>
            </View>
            <FieldError message={errors.confirmation} reserveText="De wachtwoorden komen niet overeen." color={theme.error} compact={compact}/>
          </>}

          {!register && <Pressable accessibilityRole="button" onPress={() => showMessage({ kind: 'info', text: 'Wachtwoord herstellen is nog niet beschikbaar.' })} style={styles.forgot}>
            <Text style={[styles.forgotText, { color: theme.ink }]}>Wachtwoord vergeten?</Text>
          </Pressable>}
          <View style={[styles.actions, horizontalActions && styles.compactActions]}>
            <View style={horizontalActions ? styles.compactSubmit : styles.submit}><PrimaryButton title={submitting ? 'Even wachten…' : register ? 'Registreren' : 'Inloggen'} theme={theme} onPress={() => void submit()} disabled={submitting} compact/></View>
            <Pressable accessibilityRole="button" accessibilityLabel={register ? 'Heb je al een account? Log in' : 'Nog geen account? Registreer'} onPress={onSwitch} style={[styles.switch, horizontalActions && styles.compactSwitch]}>
              <Text style={{ color: theme.muted, textAlign: 'center', fontSize: 13, lineHeight: 18 }}>{!horizontalActions && (register ? 'Heb je al een account? ' : 'Nog geen account? ')}
                <Text style={{ color: theme.ink, fontWeight: '700' }}>{register ? 'Log in' : 'Registreer'}</Text>
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </ScrollView>
  </KeyboardAvoidingView>
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { overflow: 'hidden' },
  headerInner: { width: '100%', maxWidth: 440, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12 },
  headerBalance: { width: 44 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: 20, lineHeight: 26, fontWeight: '700', textAlign: 'center' },
  cardContainer: { flexGrow: 1, paddingHorizontal: 10, paddingTop: 8, paddingBottom: 10 },
  content: { flexGrow: 1, width: '100%', maxWidth: 440, alignSelf: 'center', borderRadius: 28, overflow: 'hidden' },
  sheet: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 8 },
  compactSheet: { paddingHorizontal: 16, paddingTop: 4 },
  label: { fontSize: 14, lineHeight: 18, fontWeight: '700', marginBottom: 6 },
  compactLabel: { marginBottom: 2 },
  passwordLabel: { marginTop: 6 },
  compactFieldGap: { marginTop: 4 },
  inputBox: { minHeight: 48, borderRadius: 6, borderWidth: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12 },
  compactInputBox: { minHeight: 44 },
  input: { flex: 1, minWidth: 0, minHeight: 46, fontSize: 16, lineHeight: 20, paddingVertical: 12, paddingHorizontal: 0 },
  compactInput: { minHeight: 42, paddingVertical: 10 },
  eye: { width: 44, height: 40, alignItems: 'center', justifyContent: 'center', marginRight: -8 },
  forgot: { alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center' },
  forgotText: { fontSize: 12, fontWeight: '700' },
  actions: { marginTop: 12 },
  compactActions: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 },
  submit: { width: '100%', maxWidth: 240, alignSelf: 'center' },
  compactSubmit: { flex: 1 },
  switch: { minHeight: 44, marginTop: 4, paddingVertical: 8, alignItems: 'center', justifyContent: 'center' },
  compactSwitch: { flex: 1, minHeight: 48, marginTop: 0, paddingVertical: 4 },
})
