import React, { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, findNodeHandle, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle, Defs, Mask, Path, Rect } from 'react-native-svg'
import { Button, ui } from '../../../shared/components/AppUI'
import type { AppTheme } from '../../../shared/theme/appTheme'
import { appTourSteps, getTourCardLayout, type TourRect } from '../models/appTour'

export function AppTourOverlay({ theme, step, target, onPrevious, onNext, onSkip, sessionOnly }: {
  theme: AppTheme; step: number; target?: TourRect; onPrevious: () => void; onNext: () => void; onSkip: () => void; sessionOnly: boolean
}) {
  const insets = useSafeAreaInsets()
  const window = useWindowDimensions()
  const [viewport, setViewport] = useState({ width: window.width, height: window.height })
  const title = useRef<React.ComponentRef<typeof Text>>(null)
  const current = appTourSteps[step]
  const intro = current.id === 'intro'
  const last = step === appTourSteps.length - 1
  const card = getTourCardLayout(viewport.width, viewport.height, insets, target, intro)

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const handle = findNodeHandle(title.current)
      if (typeof handle === 'number') AccessibilityInfo.setAccessibilityFocus(handle)
    })
    return () => cancelAnimationFrame(frame)
  }, [step])

  return <View accessibilityViewIsModal onAccessibilityEscape={onSkip} style={StyleSheet.absoluteFill} onLayout={({ nativeEvent: { layout } }) => {
    setViewport(previous => previous.width === layout.width && previous.height === layout.height ? previous : { width: layout.width, height: layout.height })
  }}>
    <Svg pointerEvents="none" width={viewport.width} height={viewport.height} style={StyleSheet.absoluteFill} accessibilityElementsHidden>
      <Defs><Mask id="app-tour-spotlight" maskUnits="userSpaceOnUse" x={0} y={0} width={viewport.width} height={viewport.height}>
        <Rect width={viewport.width} height={viewport.height} fill="white"/>
        {target && <Circle cx={target.x + target.width / 2} cy={target.y + target.height / 2} r={Math.max(target.width, target.height) / 2 + 2} fill="black"/>}
      </Mask></Defs>
      <Rect width={viewport.width} height={viewport.height} fill="#000000" opacity={0.62} mask="url(#app-tour-spotlight)"/>
    </Svg>
    <Pressable accessible={false} importantForAccessibility="no" style={StyleSheet.absoluteFill} onPress={() => {}}/>
    <View style={intro ? { position: 'absolute', width: card.width, left: card.left, top: insets.top + 16, bottom: insets.bottom + 16, justifyContent: 'center' } : { position: 'absolute', width: card.width, left: card.left, bottom: card.bottom }}>
      <ScrollView key={step} bounces={false} style={{ flexGrow: 0, maxHeight: card.maxHeight, backgroundColor: theme.card, borderRadius: 24 }} contentContainerStyle={{ padding: 24 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <View accessible accessibilityRole="progressbar" accessibilityLabel="Voortgang uitleg" accessibilityValue={{ min: 1, max: appTourSteps.length, now: step + 1, text: `Stap ${step + 1} van ${appTourSteps.length}` }} style={{ flex: 1, height: 28 }}>
            <Svg width="100%" height={28} viewBox="0 0 280 28" accessible={false} accessibilityElementsHidden>
              <Path d="M12 14H268" stroke={theme.divider} strokeWidth={2}/>
              <Path d={`M12 14H${12 + step * 64}`} stroke={theme.accent} strokeWidth={2}/>
              {appTourSteps.map((item, index) => <Circle key={item.id} cx={12 + index * 64} cy={14} r={index === step ? 7 : 4} fill={index <= step ? theme.accent : theme.divider}/>)}
            </Svg>
          </View>
          <Pressable accessibilityRole="button" onPress={onSkip} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }}><Text style={{ color: theme.ink, fontSize: 14 }}>Overslaan</Text></Pressable>
        </View>
        <Text style={{ color: theme.muted, fontSize: 12, marginTop: 6 }}>STAP {step + 1} VAN {appTourSteps.length}</Text>
        <Text ref={title} accessibilityRole="header" style={[ui.heading, { color: theme.ink, fontSize: 26, marginTop: 8 }]}>{current.title}</Text>
        <Text style={[ui.body, { color: theme.muted, marginTop: 10 }]}>{current.description}</Text>
        {sessionOnly && <Text style={{ color: theme.muted, fontSize: 12, marginTop: 12 }}>Je voortgang wordt mogelijk alleen tijdens deze sessie bewaard.</Text>}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 22 }}>
          {step > 0 && <View style={{ flex: 1, minWidth: 120 }}><Button theme={theme} title="Vorige" secondary onPress={onPrevious}/></View>}
          <View style={{ flex: 1, minWidth: 120 }}><Button theme={theme} title={intro ? 'Laten we beginnen' : last ? 'Aan de slag' : 'Volgende'} onPress={onNext}/></View>
        </View>
      </ScrollView>
      {!intro && target && <Svg pointerEvents="none" width={18} height={10} style={{ position: 'absolute', left: card.pointerLeft, bottom: -9 }}><Path d="M0 0H18L9 10Z" fill={theme.card}/></Svg>}
    </View>
  </View>
}
