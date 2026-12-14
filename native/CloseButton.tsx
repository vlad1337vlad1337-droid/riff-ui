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
// https://riffui.com/components/close-button/

import * as React from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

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

function useTween(value: number, duration = 180, layout = false) {
  const reduced = useReducedMotion()
  const [mix] = React.useState(() => new Animated.Value(value))
  React.useEffect(() => {
    if (reduced) {
      mix.setValue(value)
      return
    }
    const transition = Animated.timing(mix, {
      toValue: value, duration, easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web' && !layout,
    })
    transition.start()
    return () => transition.stop()
  }, [value, mix, duration, reduced, layout])
  return mix
}

export type CloseButtonProps = Theme & {
  label?: string
  onPress: () => void
  disabled?: boolean
}

export function CloseButton({ label = 'Close', onPress, disabled = false, ...theme }: CloseButtonProps) {
  const c = colors(theme)
  const [pressed, press] = React.useState(false)
  const [hover, setHover] = React.useState(false)
  const mix = useTween(pressed ? 1 : hover ? 0.32 : 0, 130)
  return (
    <Pressable
      role="button" accessibilityLabel={label} disabled={disabled}
      onHoverIn={() => setHover(true)} onHoverOut={() => setHover(false)}
      onPressIn={() => press(true)} onPressOut={() => press(false)} onPress={onPress}
      style={[styles.target, { outlineColor: c.ink, opacity: disabled ? 0.45 : 1 }]}
    >
      <Animated.View style={[styles.icon, {
        backgroundColor: c.soft, borderRadius: c.radius * 1.5,
        transform: [{ rotate: mix.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '35deg'] }) }],
      }]}>
        <Animated.View style={[StyleSheet.absoluteFill, {
          backgroundColor: c.accent, opacity: Animated.multiply(mix, 0.2),
        }]} />
        {[-45, 45].map(deg => (
          <View key={deg} style={[styles.line, { backgroundColor: c.ink, transform: [{ rotate: deg + 'deg' }] }]} />
        ))}
      </Animated.View>
    </Pressable>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [visible, show] = React.useState(true)
  return visible ? (
    <View style={[styles.notice, { borderRadius: c.radius, backgroundColor: c.surface, borderColor: c.line }]}>
      <View style={[styles.dot, { backgroundColor: c.accent }]} />
      <Text style={{ flex: 1, color: c.ink, fontSize: 14, fontWeight: '600' }}>Export ready</Text>
      <CloseButton {...theme} label="Dismiss notice" onPress={() => show(false)} />
    </View>
  ) : (
    <Pressable role="button" onPress={() => show(true)} style={styles.target}>
      <Text style={{ color: c.ink, fontWeight: '600' }}>Show notice</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  target: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22 },
  icon: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  line: { position: 'absolute', width: 15, height: 1.8, borderRadius: 2 },
  notice: { width: '100%', maxWidth: 270, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, paddingLeft: 17, borderWidth: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
})
