import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Animated, Easing } from 'react-native'
import { appThemes, blendAppTheme, type AppColorScheme } from './appTheme'

export function useAppTheme(scheme: AppColorScheme, motionEnabled: boolean) {
  const target = scheme === 'dark' ? 1 : 0
  const [mix, setMix] = useState<number>(target)
  const [progress] = useState(() => new Animated.Value(target))
  const currentMix = useRef<number>(target)

  useLayoutEffect(() => {
    const listener = progress.addListener(({ value }) => {
      currentMix.current = value
      setMix(value)
    })
    return () => progress.removeListener(listener)
  }, [progress])

  useLayoutEffect(() => {
    if (!motionEnabled) {
      progress.setValue(target)
      return
    }
    if (currentMix.current === target) return

    const animation = Animated.timing(progress, {
      toValue: target,
      duration: 1000,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: false,
      isInteraction: false,
    })
    animation.start()
    return () => animation.stop()
  }, [motionEnabled, progress, target])

  return useMemo(() => motionEnabled ? blendAppTheme(mix) : appThemes[scheme], [mix, motionEnabled, scheme])
}
