import { useRef, type ComponentRef } from 'react'
import { Keyboard, ScrollView, TextInput, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native'

const fieldMargin = 12

export function useFocusedFieldScroll(enabled: boolean) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null)
  const viewportHeight = useRef(0)
  const scrollOffset = useRef(0)

  const reveal = (animated: boolean) => {
    if (!enabled) return
    const scroll = scrollRef.current
    const content = scroll?.getInnerViewRef()
    const input = TextInput.State.currentlyFocusedInput()
    if (!scroll || !content || !input || viewportHeight.current <= 0) return

    const stillFocused = () => scrollRef.current === scroll && TextInput.State.currentlyFocusedInput() === input
    input.measureLayout(content, (_left, top, _width, height) => {
      if (!stillFocused()) return
      scroll.measureInWindow((_left, viewportTop) => {
        if (!stillFocused()) return
        const keyboard = Keyboard.metrics()
        const visibleHeight = keyboard && keyboard.height > 0 && keyboard.screenY > 0
          ? Math.min(viewportHeight.current, Math.max(0, keyboard.screenY - viewportTop))
          : viewportHeight.current
        if (visibleHeight <= 0) return

        const visibleTop = scrollOffset.current
        const fieldBottom = top + height
        if (fieldBottom + fieldMargin > visibleTop + visibleHeight) {
          scroll.scrollTo({ y: fieldBottom + fieldMargin - visibleHeight, animated })
        } else if (top - fieldMargin < visibleTop) {
          scroll.scrollTo({ y: Math.max(0, top - fieldMargin), animated })
        }
      })
    })
  }

  const onLayout = ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    const shrank = layout.height < viewportHeight.current
    viewportHeight.current = layout.height
    if (shrank) reveal(false)
  }
  return {
    scrollRef,
    onLayout,
    onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => { scrollOffset.current = event.nativeEvent.contentOffset.y },
    onFocus: () => reveal(true),
    onKeyboardDidShow: () => reveal(false),
    onContentSizeChange: () => reveal(false),
  }
}
