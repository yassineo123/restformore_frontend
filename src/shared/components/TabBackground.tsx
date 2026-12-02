import React from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Defs, Ellipse, LinearGradient, Rect, Stop } from 'react-native-svg'
import { tabOrder } from '../models/app'
import type { AppTheme } from '../theme/appTheme'

const designPageWidth = 403
const designWidth = designPageWidth * tabOrder.length
const designHeight = 760
const circles = [
  { cx: 113, cy: 440, rx: 320, ry: 86, angle: -12, faint: false },
  { cx: 52, cy: 500, rx: 327, ry: 79, angle: -17, faint: true },
  { cx: 517, cy: 411, rx: 287, ry: 103, angle: -9, faint: false },
  { cx: 611, cy: 474, rx: 316, ry: 80, angle: 13, faint: true },
  { cx: 933, cy: 453, rx: 290, ry: 91, angle: 11, faint: false },
  { cx: 1020, cy: 501, rx: 306, ry: 78, angle: -9, faint: true },
  { cx: 1357, cy: 402, rx: 300, ry: 98, angle: -15, faint: false },
  { cx: 1463, cy: 467, rx: 260, ry: 77, angle: -6, faint: true },
]

export function TabBackground({ theme, pageWidth }: { theme: AppTheme; pageWidth: number }) {
  return <View
    pointerEvents="none"
    accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants"
    style={[StyleSheet.absoluteFill, styles.row]}
  >
    {/* Keep SVG bitmaps one page wide on Android while using the same artwork coordinates. */}
    {tabOrder.map((tab, index) => {
      const gradientId = `tab-sky-${tab}`
      return <View key={tab} style={[styles.slice, { width: pageWidth }]}>
        <Svg
          width="100%"
          height="100%"
          viewBox={`${index * designPageWidth} 0 ${designPageWidth} ${designHeight}`}
          preserveAspectRatio="none"
        >
          <Defs>
            <LinearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={theme.skyTop}/>
              <Stop offset="49%" stopColor={theme.skyBottom}/>
              <Stop offset="78%" stopColor={theme.surface}/>
              <Stop offset="100%" stopColor={theme.surface}/>
            </LinearGradient>
          </Defs>
          <Rect width={designWidth} height={designHeight} fill={`url(#${gradientId})`}/>
          {circles.map(({ cx, cy, rx, ry, angle, faint }) =>
            <Ellipse
              key={cx}
              cx={cx}
              cy={cy}
              rx={rx}
              ry={ry}
              transform={`rotate(${angle} ${cx} ${cy})`}
              fill={faint ? theme.skyCurveFaint : theme.skyCurve}
            />
          )}
        </Svg>
      </View>
    })}
  </View>
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  slice: { flexShrink: 0 },
})
