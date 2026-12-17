import React, { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Switch, Text, TextInput, View, type LayoutRectangle, type TextInputProps, type StyleProp, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Bell, CalendarDays, ChevronLeft, ChevronRight, House, UserRound, type LucideIcon } from 'lucide-react-native'
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg'
import type { AppTheme } from '../theme/appTheme'
import { tabOrder, type Tab } from '../models/app'
import { AmbientParticles } from './AmbientParticles'
import { TabPageContext } from './TabPager'
import { useFocusedFieldScroll } from '../hooks/useFocusedFieldScroll'

const FocusedFieldContext = createContext<(() => void) | undefined>(undefined)

export const ui = StyleSheet.create({
  title: { fontSize: 32, fontWeight: '400', fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif' },
  heading: { fontSize: 21, fontWeight: '400', fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif' },
  body: { fontSize: 15, lineHeight: 22 }, label: { fontSize: 13, fontWeight: '700', marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 }, spread: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  section: { marginTop: 28 }, spacer: { flexGrow: 1, minHeight: 30 },
})

function Sky({ theme }: { theme: AppTheme }) {
  return <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Svg width="100%" height="100%" viewBox="0 0 403 466" preserveAspectRatio="none">
    <Defs><LinearGradient id="app-sky" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={theme.skyTop}/><Stop offset="1" stopColor={theme.skyBottom}/></LinearGradient></Defs>
    <Rect width={403} height={466} fill="url(#app-sky)"/>
  </Svg></View>
}

export function Page({ theme, header, children, contentStyle, compact = false, footer, keyboardAware = false }: PropsWithChildren<{ theme: AppTheme; header: React.ReactNode; contentStyle?: StyleProp<ViewStyle>; compact?: boolean; footer?: React.ReactNode; keyboardAware?: boolean }>) {
  const insets = useSafeAreaInsets()
  const tabPage = useContext(TabPageContext)
  const inTabPager = tabPage !== undefined
  const backgroundColor = inTabPager ? 'transparent' : theme.surface
  const sheetPadding = inTabPager ? 12 : compact ? 16 : 22
  const focusedField = useFocusedFieldScroll(keyboardAware)
  const nativeKeyboardInsets = keyboardAware && Platform.OS === 'ios'
  return <KeyboardAvoidingView style={{ flex: 1, backgroundColor }} behavior={keyboardAware || Platform.OS === 'ios' ? 'padding' : undefined} enabled={!nativeKeyboardInsets}><FocusedFieldContext.Provider value={keyboardAware ? focusedField.onFocus : undefined}>
    {!inTabPager && <StatusBar barStyle={theme.dark ? 'light-content' : 'dark-content'}/>}
    <ScrollView ref={focusedField.scrollRef} onLayout={keyboardAware ? focusedField.onLayout : undefined} onScroll={keyboardAware ? focusedField.onScroll : undefined} scrollEventThrottle={keyboardAware ? 16 : undefined} automaticallyAdjustKeyboardInsets={nativeKeyboardInsets} onKeyboardDidShow={keyboardAware ? focusedField.onKeyboardDidShow : undefined} onContentSizeChange={keyboardAware ? focusedField.onContentSizeChange : undefined} removeClippedSubviews={keyboardAware ? false : undefined} style={{ backgroundColor }} nestedScrollEnabled={inTabPager} directionalLockEnabled={inTabPager} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, backgroundColor }} bounces={false}>
      {tabPage ? <View style={{ minHeight: tabPage.headerHeight }}>
        <View onLayout={event => tabPage.reportHeaderHeight(event.nativeEvent.layout.height)}>{header}</View>
      </View> : header}
      <View style={[styles.sheet, inTabPager && styles.tabSheet, compact && { paddingTop: 12 }, { backgroundColor: theme.surface, paddingLeft: sheetPadding + insets.left, paddingRight: sheetPadding + insets.right, paddingBottom: footer ? 8 : inTabPager ? 22 : Math.max(insets.bottom, 24) }]}><View style={[styles.content, contentStyle]}>{children}</View></View>
    </ScrollView>
    {footer && <View style={{ backgroundColor: theme.surface, paddingLeft: (compact ? 16 : 22) + insets.left, paddingRight: (compact ? 16 : 22) + insets.right, paddingTop: 8, paddingBottom: Math.max(insets.bottom, 12) }}><View style={[styles.content, { flexGrow: 0 }]}>{footer}</View></View>}
  </FocusedFieldContext.Provider></KeyboardAvoidingView>
}

export function Header({ theme, title, titleMarginTop = 0, eyebrow, onBack, children, tall = false, transparent = false, minimumHeight, particles = false, compact = false }: PropsWithChildren<{ theme: AppTheme; title?: string; titleMarginTop?: number; eyebrow?: string; onBack?: () => void; tall?: boolean; transparent?: boolean; minimumHeight?: number; particles?: boolean; compact?: boolean }>) {
  const insets = useSafeAreaInsets()
  const inTabPager = useContext(TabPageContext) !== undefined
  return <View style={{ paddingTop: insets.top + (compact ? 8 : 18), paddingBottom: compact ? 36 : 46, minHeight: minimumHeight !== undefined ? minimumHeight + insets.top : compact ? undefined : (tall ? 340 : 205) + insets.top, justifyContent: compact ? 'center' : undefined }}>
    {!inTabPager && !transparent && <Sky theme={theme}/>}
    {particles && <AmbientParticles theme={theme}/>}
    <View style={[styles.headerContent, compact && { flexDirection: 'row', alignItems: 'center', gap: 12 }, { paddingLeft: (compact ? 16 : 28) + insets.left, paddingRight: (compact ? 16 : 28) + insets.right + (onBack ? 56 : 0) }]}>
      {eyebrow && <Text style={{ color: theme.ink, fontSize: 14, marginBottom: 8, marginTop: onBack ? 0 : 18 }}>{eyebrow}</Text>}
      {title && <Text accessibilityRole="header" style={[ui.title, compact && { flex: 1, fontSize: 34 }, { color: theme.ink, marginTop: titleMarginTop }]}>{title}</Text>}
      {children}
      {onBack && <Pressable accessibilityRole="button" accessibilityLabel="Terug" onPress={onBack} style={[styles.back, styles.backTopRight, { backgroundColor: theme.backButton }]}><ChevronLeft size={26} color={theme.ink}/></Pressable>}
    </View>
  </View>
}

const tabItems: Record<Tab, { label: string; icon: LucideIcon }> = {
  home: { label: 'Plannen', icon: House },
  routine: { label: 'Routine', icon: CalendarDays },
  notifications: { label: 'Notificaties', icon: Bell },
  profile: { label: 'Profiel', icon: UserRound },
}

const sameFrame = (first: LayoutRectangle | null | undefined, second: LayoutRectangle) => first?.x === second.x && first?.y === second.y && first?.width === second.width && first?.height === second.height

export function BottomNavigation({ theme, selected, onSelect, notificationCount = 0, onTabLayout }: { theme: AppTheme; selected: Tab; onSelect: (tab: Tab) => void; notificationCount?: number; onTabLayout?: (targets: Partial<Record<Tab, LayoutRectangle>>) => void }) {
  const insets = useSafeAreaInsets()
  const [barFrame, setBarFrame] = useState<LayoutRectangle | null>(null)
  const [rowFrame, setRowFrame] = useState<LayoutRectangle | null>(null)
  const [tabFrames, setTabFrames] = useState<Partial<Record<Tab, LayoutRectangle>>>({})
  const [iconFrames, setIconFrames] = useState<Partial<Record<Tab, LayoutRectangle>>>({})
  useEffect(() => {
    if (!onTabLayout || !barFrame || !rowFrame || tabOrder.some(tab => !tabFrames[tab] || !iconFrames[tab])) return
    const targets: Partial<Record<Tab, LayoutRectangle>> = {}
    for (const tab of tabOrder) {
      const frame = tabFrames[tab]!
      const icon = iconFrames[tab]!
      targets[tab] = { x: barFrame.x + rowFrame.x + frame.x + icon.x, y: barFrame.y + rowFrame.y + frame.y + icon.y, width: icon.width, height: icon.height }
    }
    onTabLayout(targets)
  }, [barFrame, rowFrame, tabFrames, iconFrames, onTabLayout])
  return <View onLayout={({ nativeEvent: { layout } }) => setBarFrame(previous => sameFrame(previous, layout) ? previous : layout)} style={{ backgroundColor: theme.surface, borderTopWidth: 1, borderTopColor: theme.divider, paddingBottom: Math.max(insets.bottom, 8), paddingLeft: insets.left, paddingRight: insets.right }}><View onLayout={({ nativeEvent: { layout } }) => setRowFrame(previous => sameFrame(previous, layout) ? previous : layout)} style={styles.nav}>
    {tabOrder.map(tab => {
      const { label, icon: Icon } = tabItems[tab]
      const isSelected = selected === tab
      const hasUnreadNotifications = tab === 'notifications' && notificationCount > 0
      const isFilled = isSelected && tab !== 'routine'
      const strokeWidth = isSelected ? 2.8 : 1.8
      // Gesloten vlakken voorkomen uitstekende lijneinden bij de ingevulde iconen.
      return <Pressable key={tab} onLayout={({ nativeEvent: { layout } }) => setTabFrames(previous => sameFrame(previous[tab], layout) ? previous : { ...previous, [tab]: layout })} accessibilityRole="tab" accessibilityState={{ selected: isSelected }} accessibilityLabel={hasUnreadNotifications ? label + ', ' + notificationCount + ' ongelezen' : label} onPress={() => onSelect(tab)} style={styles.tab}><View onLayout={({ nativeEvent: { layout } }) => setIconFrames(previous => sameFrame(previous[tab], layout) ? previous : { ...previous, [tab]: layout })} style={styles.navIcon}>
        {isFilled ? <Svg width={30} height={30} viewBox="0 0 24 24" fill={theme.ink} stroke="none" accessible={false} accessibilityElementsHidden>
          {tab === 'home' && <Path d="M2 10a2 2 0 0 1 .7-1.5l8-7a2 2 0 0 1 2.6 0l8 7A2 2 0 0 1 22 10v10a2 2 0 0 1-2 2h-5v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8H4a2 2 0 0 1-2-2Z"/>}
          {tab === 'notifications' && <><Path d="M12 2a7 7 0 0 1 7 7c0 3.8 1.2 5.2 2.7 6.8A1.3 1.3 0 0 1 20.75 18H3.25a1.3 1.3 0 0 1-.95-2.2C3.8 14.2 5 12.8 5 9a7 7 0 0 1 7-7Z"/><Path d="M9.5 20h5a2.5 2.5 0 0 1-5 0Z"/></>}
          {tab === 'profile' && <><Circle cx={12} cy={8} r={5}/><Path d="M3 21a9 9 0 0 1 18 0v1H3Z"/></>}
        </Svg> : <Icon color={theme.ink} size={30} strokeWidth={strokeWidth} fill="none"/>}
        {hasUnreadNotifications && <View accessibilityElementsHidden style={[styles.notificationBadge, { backgroundColor: theme.error, borderColor: theme.surface }]}><Text style={{ color: theme.primaryText, fontSize: 10, fontWeight: '800', lineHeight: 13 }}>{notificationCount > 99 ? '99+' : notificationCount}</Text></View>}
      </View><Text style={{ color: theme.ink, fontSize: 11, textAlign: 'center', fontWeight: isSelected ? '700' : '400' }}>{label}</Text></Pressable>
    })}
  </View></View>
}

export function Button({ theme, title, onPress, secondary = false, disabled = false }: { theme: AppTheme; title: string; onPress: () => void; secondary?: boolean; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.button, { backgroundColor: secondary ? 'transparent' : theme.primary, borderColor: theme.primary, opacity: disabled ? 0.5 : pressed ? 0.75 : 1 }]}><Text style={{ color: secondary ? theme.ink : theme.primaryText, fontSize: 16, fontWeight: '700', textAlign: 'center' }}>{title}</Text></Pressable>
}

export function Card({ theme, children, style }: PropsWithChildren<{ theme: AppTheme; style?: StyleProp<ViewStyle> }>) {
  return <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.divider }, style]}>{children}</View>
}

export function MenuRow({ theme, title, value, onPress, icon: Icon, last = false, subtitle }: { theme: AppTheme; title: string; value?: string; onPress: () => void; icon?: LucideIcon; last?: boolean; subtitle?: string }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.menu, { borderBottomColor: theme.divider, borderBottomWidth: last ? 0 : 1, opacity: pressed ? 0.6 : 1 }]}>
    {Icon && <View style={[styles.menuIcon, { backgroundColor: theme.soft }]}><Icon size={23} color={theme.ink} strokeWidth={1.8}/></View>}
    <View style={{ flex: 1 }}><Text style={{ color: theme.ink, fontWeight: '700', fontSize: 15 }}>{title}</Text>{subtitle && <Text style={{ color: theme.muted, fontSize: 12, lineHeight: 18, marginTop: 4 }}>{subtitle}</Text>}</View>
    {value && <Text style={{ color: theme.muted, fontSize: 13, flexShrink: 1, textAlign: 'right' }}>{value}</Text>}<ChevronRight color={theme.muted} size={20}/>
  </Pressable>
}

export function Field({ theme, label, error, trailing, inlineLabel = false, compact = false, inputRef, ...props }: TextInputProps & { theme: AppTheme; label: string; error?: string; trailing?: React.ReactNode; inlineLabel?: boolean; compact?: boolean; inputRef?: React.Ref<React.ComponentRef<typeof TextInput>> }) {
  const revealFocusedField = useContext(FocusedFieldContext)
  return <View>{!inlineLabel && <Text style={[ui.label, compact && { marginBottom: 4 }, { color: theme.ink }]}>{label}</Text>}<View style={[styles.field, compact && { paddingHorizontal: 14 }, { backgroundColor: theme.card, borderColor: error ? theme.error : theme.divider }]}>{inlineLabel && <Text style={{ color: theme.muted, fontSize: 14, marginRight: 8 }}>{label}</Text>}<TextInput {...props} ref={inputRef} onFocus={event => { props.onFocus?.(event); revealFocusedField?.() }} accessibilityLabel={label} placeholderTextColor={theme.muted} style={[styles.input, compact && { minHeight: 44, paddingVertical: 10 }, { color: theme.ink }, inlineLabel && { textAlign: 'right', fontWeight: '700' }, props.multiline && { minHeight: 150, textAlignVertical: 'top' }, props.style]}/>{trailing}</View>{error && <Text accessibilityRole="alert" style={{ color: theme.error, fontSize: 13, marginTop: 6 }}>{error}</Text>}</View>
}

export function Toggle({ theme, label, value, onChange, subtitle, compact = false }: { theme: AppTheme; label: string; value: boolean; onChange: (value: boolean) => void; subtitle?: string; compact?: boolean }) {
  return <View style={[styles.toggle, compact && { minHeight: 56, paddingVertical: 8 }, { borderColor: theme.divider }]}><View style={{ flex: 1 }}><Text style={{ color: theme.ink, fontSize: compact ? 14 : 15, fontWeight: '700' }}>{label}</Text>{subtitle && <Text style={{ color: theme.muted, fontSize: 13, lineHeight: 19, marginTop: 4 }}>{subtitle}</Text>}</View><Switch accessibilityLabel={label} value={value} onValueChange={onChange} trackColor={{ false: theme.divider, true: theme.primary }} thumbColor={theme.surface}/></View>
}

export function Chip({ theme, label, selected, onPress, compact = false }: { theme: AppTheme; label: string; selected: boolean; onPress: () => void; compact?: boolean }) {
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: selected }} onPress={onPress} style={({ pressed }) => [styles.chip, compact && { minWidth: 44, paddingHorizontal: 7 }, { backgroundColor: selected ? theme.primary : 'transparent', borderColor: theme.border, opacity: pressed ? 0.7 : 1 }]}><Text style={{ color: selected ? theme.primaryText : theme.ink, fontSize: 14, fontWeight: '700', textAlign: 'center' }}>{label}</Text></Pressable>
}

export function Notice({ theme, children }: PropsWithChildren<{ theme: AppTheme }>) {
  return <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ color: theme.ink, backgroundColor: theme.soft, padding: 14, borderRadius: 16, fontSize: 14, lineHeight: 21, marginTop: 16 }}>{children}</Text>
}

const styles = StyleSheet.create({
  tabSheet: { marginHorizontal: 10 },
  sheet: { flexGrow: 1, marginTop: -24, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 28 }, content: { width: '100%', maxWidth: 560, alignSelf: 'center', flexGrow: 1 }, headerContent: { width: '100%', maxWidth: 616, alignSelf: 'center', position: 'relative' }, back: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: 18 }, backTopRight: { position: 'absolute', top: 0, right: 12, marginBottom: 0 },
  nav: { flexDirection: 'row', width: '100%', maxWidth: 604, alignSelf: 'center' }, tab: { flex: 1, minHeight: 72, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }, navIcon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginBottom: 3, position: 'relative' }, notificationBadge: { position: 'absolute', top: -1, right: 1, minWidth: 19, height: 19, paddingHorizontal: 3, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  button: { minHeight: 56, borderRadius: 32, borderWidth: 1.5, paddingVertical: 14, paddingHorizontal: 24, alignItems: 'center', justifyContent: 'center' }, card: { borderWidth: 1, borderRadius: 26, paddingHorizontal: 18 }, menu: { minHeight: 60, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }, menuIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }, field: { borderWidth: 1, borderRadius: 21, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20 }, input: { flex: 1, minWidth: 0, minHeight: 56, paddingVertical: 16, fontSize: 15, lineHeight: 22 }, toggle: { minHeight: 64, paddingVertical: 12, flexDirection: 'row', gap: 12, alignItems: 'center' }, chip: { minHeight: 44, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 24, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
})
