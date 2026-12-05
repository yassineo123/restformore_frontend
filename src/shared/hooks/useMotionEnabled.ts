import { useEffect, useState } from 'react'
import { AccessibilityInfo } from 'react-native'

export function useMotionEnabled() {
  const [motionEnabled, setMotionEnabled] = useState(false)

  useEffect(() => {
    let readInitialPreference = true
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', reduced => {
      readInitialPreference = false
      setMotionEnabled(!reduced)
    })
    AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (readInitialPreference) setMotionEnabled(!reduced)
    }).catch(() => {})
    return () => {
      readInitialPreference = false
      subscription.remove()
    }
  }, [])

  return motionEnabled
}
