/*
MIT License

Copyright (c) 2026 Riff UI contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

// Category: Actions
// https://riffui.com/components/pressable-feedback/

import * as React from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

function colors({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent, radius, dark,
    ink: dark ? '#fafafa' : '#171717',
    muted: dark ? '#bcbcbc' : '#636367',
    surface: dark ? '#202020' : '#fff',
    soft: dark ? '#363639' : '#f1f1f3',
    line: dark ? '#424245' : '#e5e5e7',
  }
}

function useReducedMotion() {
  const [reduced, setReduced] = React.useState(true)
  React.useEffect(() => {
    if (Platform.OS === 'web') {
      type Media = {
        matches: boolean
        addEventListener?: (name: string, fn: () => void) => void
        removeEventListener?: (name: string, fn: () => void) => void
      }
      const media = (globalThis as { matchMedia?: (query: string) => Media })
        .matchMedia?.('(prefers-reduced-motion: reduce)')
      if (!media) return
      const update = () => setReduced(media.matches)
      update()
      media.addEventListener?.('change', update)
      return () => media.removeEventListener?.('change', update)
    }
    let live = true
    const update = (value: boolean) => { if (live) setReduced(value) }
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', update)
    AccessibilityInfo.isReduceMotionEnabled().then(update, () => update(true))
    return () => { live = false; sub.remove() }
  }, [])
  return reduced
}

export type PressableFeedbackProps = Theme & {
  label: string
  children: React.ReactNode
  onPress: () => void
  disabled?: boolean
}

export function PressableFeedback({ label, children, onPress, disabled = false, ...theme }: PressableFeedbackProps) {
  const c = colors(theme)
  const reduced = useReducedMotion()
  const [motion] = React.useState(() => ({ scale: new Animated.Value(1), ripple: new Animated.Value(1) }))
  const [point, setPoint] = React.useState({ x: 0, y: 0, size: 0 })
  const bounds = React.useRef({ width: 0, height: 0 })
  const driver = Platform.OS !== 'web'

  React.useEffect(() => {
    motion.scale.setValue(1)
    motion.ripple.setValue(1)
    return () => { motion.scale.stopAnimation(); motion.ripple.stopAnimation() }
  }, [motion, disabled, reduced])

  function pressIn(event: GestureResponderEvent) {
    if (reduced) return
    const { width, height } = bounds.current
    const { locationX, locationY } = event.nativeEvent
    setPoint({
      x: Number.isFinite(locationX) ? locationX : width / 2,
      y: Number.isFinite(locationY) ? locationY : height / 2,
      size: Math.hypot(width, height),
    })
    motion.ripple.setValue(0)
    Animated.timing(motion.ripple, {
      toValue: 1, duration: 460, easing: Easing.out(Easing.quad), useNativeDriver: driver,
    }).start()
    Animated.timing(motion.scale, { toValue: 0.975, duration: 95, useNativeDriver: driver }).start()
  }
  function release() {
    if (reduced) return
    Animated.spring(motion.scale, {
      toValue: 1, mass: 0.7, stiffness: 395, damping: 28, useNativeDriver: driver,
    }).start()
  }
  return (
    <Animated.View style={{ width: '100%', maxWidth: 280, transform: [{ scale: motion.scale }] }}>
      <Pressable
        role="button" disabled={disabled} accessibilityLabel={label}
        onLayout={e => { bounds.current = e.nativeEvent.layout }}
        onPress={onPress} onPressIn={pressIn} onPressOut={release}
        style={({ pressed }) => [styles.button, {
          backgroundColor: pressed && reduced ? c.soft : c.surface, borderRadius: c.radius,
          outlineColor: c.ink, borderColor: c.line, opacity: disabled ? 0.5 : 1,
        }]}
      >
        <Animated.View aria-hidden style={{
          position: 'absolute', pointerEvents: 'none', left: point.x - point.size, top: point.y - point.size,
          width: point.size * 2, height: point.size * 2, borderRadius: point.size, backgroundColor: c.accent,
          transform: [{ scale: motion.ripple }],
          opacity: motion.ripple.interpolate({ inputRange: [0, 0.45, 1], outputRange: [0.23, 0.15, 0] }),
        }} />
        <View style={{ pointerEvents: 'none' }}>{children}</View>
      </Pressable>
    </Animated.View>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [count, set] = React.useState(0)
  return (
    <PressableFeedback {...theme} label={'Add a clap, ' + count + ' so far'} onPress={() => set(n => n + 1)}>
      <View style={styles.body}>
        <View style={styles.burst}>
          {Array.from({ length: 10 }, (_, i) => <View key={i} style={[styles.ray, {
            backgroundColor: c.accent, transform: [{ rotate: i * 18 + 'deg' }],
          }]} />)}
          <View style={[styles.core, { backgroundColor: c.surface }]} />
        </View>
        <Text style={{ fontSize: 17, fontWeight: '600', letterSpacing: -0.5, color: c.ink }}>Clap · {count}</Text>
      </View>
    </PressableFeedback>
  )
}

const styles = StyleSheet.create({
  button: { minHeight: 48, minWidth: 48, overflow: 'hidden', borderWidth: 1, justifyContent: 'center' },
  body: { padding: 20, alignItems: 'center', justifyContent: 'center', gap: 14 },
  burst: { width: 58, height: 58, alignItems: 'center', justifyContent: 'center' },
  ray: { position: 'absolute', width: 3.5, height: 58, borderRadius: 3 },
  core: { width: 23, height: 23, borderRadius: 12 },
})
