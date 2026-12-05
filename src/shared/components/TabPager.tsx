import React, { createContext, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ScrollView, StyleSheet, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native'
import { tabOrder, type Tab } from '../models/app'
import type { AppTheme } from '../theme/appTheme'
import { TabBackground } from './TabBackground'

type TabPageLayout = {
  active: boolean
  headerHeight: number
  reportHeaderHeight: (height: number) => void
}

export const TabPageContext = createContext<TabPageLayout | undefined>(undefined)

const pairedTabs: Partial<Record<Tab, Tab>> = {
  home: 'profile',
  profile: 'home',
}

type Props = {
  selected: Tab
  pages: Record<Tab, ReactNode>
  onSelect: (tab: Tab) => void
  motionEnabled: boolean
  theme: AppTheme
}

export function TabPager({ selected, pages, onSelect, motionEnabled, theme }: Props) {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions()
  const [viewport, setViewport] = useState({ width: 0, height: 0 })
  const [headerHeights, setHeaderHeights] = useState<Partial<Record<Tab, number>>>({})
  const width = viewport.width || windowWidth
  const index = tabOrder.indexOf(selected)
  const [initialOffset] = useState(() => ({ x: index * width, y: 0 }))
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null)
  const offset = useRef(initialOffset.x)
  const pendingIndex = useRef<number | null>(null)
  const previousWidth = useRef(0)

  useLayoutEffect(() => {
    if (!viewport.width) return

    const widthChanged = previousWidth.current !== width
    previousWidth.current = width
    const target = index * width
    const pending = pendingIndex.current
    if (!widthChanged && Math.abs(offset.current - target) < 1 && (pending === null || pending === index)) return

    pendingIndex.current = index
    const animated = motionEnabled && !widthChanged
    if (!animated) offset.current = target
    scroll.current?.scrollTo({ x: target, animated })
  }, [index, motionEnabled, viewport.width, width])

  const settle = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = nativeEvent.contentOffset.x
    const landedIndex = Math.round(x / width)
    const tab = tabOrder[landedIndex]
    if (!tab || (pendingIndex.current !== null && pendingIndex.current !== landedIndex)) return

    pendingIndex.current = null
    offset.current = x
    if (tab !== selected) onSelect(tab)
  }

  return <ScrollView
    ref={scroll}
    style={[styles.viewport, { backgroundColor: theme.surface }]}
    onLayout={({ nativeEvent: { layout } }) => {
      setViewport(current => current.width === layout.width && current.height === layout.height
        ? current : { width: layout.width, height: layout.height })
    }}
    contentOffset={initialOffset}
    horizontal
    pagingEnabled
    nestedScrollEnabled
    directionalLockEnabled
    disableIntervalMomentum
    decelerationRate="fast"
    bounces={false}
    overScrollMode="never"
    removeClippedSubviews={false}
    showsHorizontalScrollIndicator={false}
    scrollEventThrottle={16}
    onScroll={event => { offset.current = event.nativeEvent.contentOffset.x }}
    onScrollBeginDrag={() => { pendingIndex.current = null }}
    onScrollEndDrag={event => {
      const { contentOffset, targetContentOffset, velocity } = event.nativeEvent
      const x = contentOffset.x
      if (Math.abs(x - Math.round(x / width) * width) < 1 &&
        Math.abs(velocity?.x ?? 0) < 0.01 &&
        Math.abs((targetContentOffset?.x ?? x) - x) < 1) settle(event)
    }}
    onMomentumScrollEnd={settle}
  >
    <View style={[styles.track, { width: width * tabOrder.length, height: viewport.height || windowHeight }]}>
      <TabBackground theme={theme} pageWidth={width}/>
      {tabOrder.map(tab => {
        const active = tab === selected
        const pairedTab = pairedTabs[tab]
        const layout = {
          active,
          headerHeight: Math.max(headerHeights[tab] ?? 0, pairedTab ? headerHeights[pairedTab] ?? 0 : 0),
          reportHeaderHeight: (height: number) => {
            setHeaderHeights(current => current[tab] === height ? current : { ...current, [tab]: height })
          },
        }
        return <View
          key={tab}
          style={[styles.page, { width }]}
          accessibilityElementsHidden={!active}
          importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
        >
          <TabPageContext.Provider value={layout}>{pages[tab]}</TabPageContext.Provider>
        </View>
      })}
    </View>
  </ScrollView>
}

const styles = StyleSheet.create({
  viewport: { flex: 1, direction: 'ltr' },
  track: { flexDirection: 'row' },
  page: { flexShrink: 0, overflow: 'hidden' },
})
