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
// https://riffui.com/components/button-group/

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

function inkOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? '#000' : '#fff'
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

export type ButtonGroupProps = Theme & {
  actions: readonly { label: string; onPress: () => void; disabled?: boolean }[]
}

export function ButtonGroup({ actions, ...theme }: ButtonGroupProps) {
  const c = colors(theme)
  return (
    <View style={[s.card, { flexDirection: 'row', borderRadius: c.radius, borderColor: c.line }]}>
      {actions.map(({ label, onPress, disabled }, i) => (
        <Pressable key={label} role="button" disabled={disabled} onPress={onPress}
          style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.target, {
            flex: 1, padding: 6, backgroundColor: pressed ? c.accent : hovered ? c.soft : c.surface,
            borderLeftWidth: i ? 1 : 0, borderColor: c.line, outlineColor: c.ink, outlineOffset: -3,
          }]}>
          {({ pressed }) => <Text style={[s.label, {
            color: disabled ? c.muted : pressed ? inkOn(c.accent) : c.ink, textAlign: 'center',
          }]}>{label}</Text>}
        </Pressable>
      ))}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [zoom, setZoom] = React.useState(100)
  const scale = useTween(zoom / 100, 210)
  return (
    <View style={{ width: '100%', maxWidth: 250, gap: 12 }}>
      <View style={[s.center, { height: 94 }]}>
        <Animated.View style={[s.row, { gap: 5, transform: [{ scale }, { skewX: '-18deg' }] }]}>
          {[20, 39, 28].map(height =>
            <View key={height} style={{ width: 8, height, borderRadius: 4, backgroundColor: c.accent }} />
          )}
        </Animated.View>
      </View>
      <ButtonGroup {...theme} actions={[
        { label: '−', onPress: () => setZoom(zoom - 25), disabled: zoom <= 50 },
        { label: zoom + '%', onPress: () => setZoom(100) },
        { label: '+', onPress: () => setZoom(zoom + 25), disabled: zoom >= 200 },
      ]} />
    </View>
  )
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 306, borderWidth: 1, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  center: { alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 14, lineHeight: 19, letterSpacing: -0.15, fontWeight: '600' },
  target: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
})
