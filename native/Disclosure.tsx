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

// Category: Display
// https://riffui.com/components/disclosure/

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

export type DisclosureProps = Theme & {
  title: string
  open: boolean
  onChange: (open: boolean) => void
  children: React.ReactNode
}

function Section({ title, open, onChange, children, theme }: {
  title: string; open: boolean; onChange: (open: boolean) => void; children: React.ReactNode; theme: Theme
}) {
  const c = colors(theme)
  const mix = useTween(open ? 1 : 0, 210, true)
  const [height, measure] = React.useState<number>()
  const [hover, highlight] = React.useState(false)
  return (
    <View style={{ backgroundColor: c.surface }}>
      <Pressable role="button" aria-expanded={open} onHoverIn={() => highlight(true)} onHoverOut={() => highlight(false)} onPress={() => onChange(!open)}
        style={({ pressed }) => [s.item, { outlineOffset: -3, outlineColor: c.ink, borderRadius: c.radius * 0.7, minHeight: 48, paddingHorizontal: 15, backgroundColor: hover || pressed ? c.soft : c.surface }]}>
        <Text style={[s.label, { color: c.ink, flex: 1 }]}>{title}</Text>
        <View style={[s.center, { width: 24, height: 24, borderRadius: 12, backgroundColor: open ? c.accent : c.soft }]}>
          <Animated.View style={[s.chevron, {
            width: 7, height: 7, borderColor: open ? inkOn(c.accent) : c.ink,
            transform: [{ rotate: mix.interpolate({ inputRange: [0, 1], outputRange: ['45deg', '225deg'] }) }],
          }]} />
        </View>
      </Pressable>
      <Animated.View aria-hidden={!open} importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
        style={{ overflow: 'hidden', opacity: mix, pointerEvents: open ? 'auto' : 'none',
          height: height === undefined ? (open ? undefined : 0) : Animated.multiply(mix, height),
        }}>
        <View onLayout={e => measure(e.nativeEvent.layout.height)} style={{ flexShrink: 0, paddingHorizontal: 15, paddingBottom: 12 }}>
          {children}
        </View>
      </Animated.View>
    </View>
  )
}

export function Disclosure({ title, open, onChange, children, ...theme }: DisclosureProps) {
  const c = colors(theme)
  return (
    <View style={[s.card, { borderColor: c.line, borderRadius: c.radius }]}>
      <Section title={title} open={open} onChange={onChange} theme={theme}>{children}</Section>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [open, show] = React.useState(true)
  return (
    <Disclosure {...theme} title="File details" open={open} onChange={show}>
      {[['Format', 'WAV'], ['Sample rate', '48 kHz'], ['Size', '18.6 MB']].map(([label, value]) => (
        <View key={label} style={[s.row, { justifyContent: 'space-between', paddingVertical: 5 }]}>
          <Text style={[s.body, { color: c.muted }]}>{label}</Text>
          <Text style={[s.label, { color: c.ink }]}>{value}</Text>
        </View>
      ))}
    </Disclosure>
  )
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 306, borderWidth: 1, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  center: { alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 14, lineHeight: 19, letterSpacing: -0.15, fontWeight: '600' },
  body: { fontSize: 14, lineHeight: 21 },
  item: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 10, paddingVertical: 6 },
  chevron: { width: 8, height: 8, borderRightWidth: 2, borderBottomWidth: 2, transform: [{ rotate: '-45deg' }] },
})
