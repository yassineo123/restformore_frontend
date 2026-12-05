import { useCallback, useEffect, useRef, type ComponentRef } from 'react'
import { AccessibilityInfo, Keyboard, ScrollView, TextInput, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native'

export function useFocusedFieldScroll() {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null)
  const contentRef = useRef<ComponentRef<typeof View>>(null)
  const focused = useRef<ComponentRef<typeof TextInput> | null>(null)
  const offset = useRef(0)
  const keyboardTop = useRef<number | undefined>(undefined)
  const measurement = useRef(0)
  const frame = useRef<number | undefined>(undefined)
  const reduceMotion = useRef(false)

  const reveal = useCallback(() => {
    const scroll = scrollRef.current
    const content = contentRef.current
    const field = focused.current
    const revision = ++measurement.current
    if (!scroll || !content || !field?.isFocused()) return

    scroll.measureInWindow((_x, viewportTop, _width, viewportHeight) => {
      if (revision !== measurement.current) return
      const bottom = Math.min(viewportTop + viewportHeight, keyboardTop.current ?? Keyboard.metrics()?.screenY ?? Infinity)
      const visibleHeight = bottom - viewportTop
      if (visibleHeight <= 0) return
      field.measureLayout(content, (_left, top, _fieldWidth, height) => {
        if (revision !== measurement.current || focused.current !== field || !field.isFocused()) return
        const margin = 16
        let target = offset.current
        if (top < target + margin) target = Math.max(0, top - margin)
        else if (top + height > target + visibleHeight - margin) target = Math.max(0, top + height - visibleHeight + margin)
        else return
        scroll.scrollTo({ y: target, animated: !reduceMotion.current })
      })
    })
  }, [])

  const schedule = useCallback(() => {
    if (frame.current !== undefined) cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => { frame.current = undefined; reveal() })
  }, [reveal])

  useEffect(() => {
    let active = true
    let motionChanged = false
    AccessibilityInfo.isReduceMotionEnabled().then(value => { if (active && !motionChanged) reduceMotion.current = value }).catch(() => {})
    const motion = AccessibilityInfo.addEventListener('reduceMotionChanged', value => { motionChanged = true; reduceMotion.current = value })
    const shown = Keyboard.addListener('keyboardDidShow', event => { keyboardTop.current = event.endCoordinates.screenY; schedule() })
    const changed = Keyboard.addListener('keyboardWillChangeFrame', event => { keyboardTop.current = event.endCoordinates.screenY; schedule() })
    const hidden = Keyboard.addListener('keyboardDidHide', () => { keyboardTop.current = undefined })
    return () => {
      active = false
      measurement.current++
      if (frame.current !== undefined) cancelAnimationFrame(frame.current)
      motion.remove(); shown.remove(); changed.remove(); hidden.remove()
    }
  }, [schedule])

  return {
    scrollRef,
    contentRef,
    onFocus: (field: ComponentRef<typeof TextInput> | null) => { focused.current = field; measurement.current++; schedule() },
    onLayout: schedule,
    onContentSizeChange: schedule,
    onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => { offset.current = event.nativeEvent.contentOffset.y },
  }
}
