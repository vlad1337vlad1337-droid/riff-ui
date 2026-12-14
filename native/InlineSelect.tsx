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

// Category: Inputs
// https://riffui.com/components/inline-select/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

type TouchState = { pressed: boolean; hovered?: boolean }
type Theme = { accent?: string; dark?: boolean; radius?: number }

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent, radius,
    text: dark ? '#f6f6f7' : '#171719',
    muted: dark ? '#c1c1c5' : '#606067',
    line: dark ? '#4a4a50' : '#dddddf',
    input: dark ? '#898991' : '#88888e',
    focus: dark ? '#d2d2d7' : '#46464a',
    surface: dark ? '#252527' : '#fff',
    soft: dark ? '#343438' : '#f1f1f3',
    danger: dark ? '#ffa8a2' : '#ad2921',
  }
}

// Access the platform preference after mount so SSR and the first render match.
function useReducedMotion() {
  const [reduced, setReduced] = useState(true)
  useEffect(() => {
    if (Platform.OS === 'web') {
      type Media = {
        matches: boolean
        addEventListener?: (name: string, fn: () => void) => void
        removeEventListener?: (name: string, fn: () => void) => void
      }
      const media = (globalThis as { matchMedia?: (query: string) => Media }).matchMedia?.('(prefers-reduced-motion: reduce)')
      if (!media) return
      const update = () => setReduced(media.matches)
      update()
      media.addEventListener?.('change', update)
      return () => media.removeEventListener?.('change', update)
    }
    let active = true
    const handle = (value: boolean) => { if (active) setReduced(value) }
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', handle)
    AccessibilityInfo.isReduceMotionEnabled().then(handle, () => handle(true))
    return () => { active = false; sub.remove() }
  }, [])
  return reduced
}

function useReveal(key: string | number | boolean) {
  const reduced = useReducedMotion()
  const [progress] = useState(() => new Animated.Value(1))
  const previous = useRef(key)
  useEffect(() => {
    const changed = key !== previous.current
    previous.current = key
    if (!changed || reduced) return progress.setValue(1)
    progress.setValue(0)
    const animation = Animated.timing(progress, {
      toValue: 1, duration: 145, easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    })
    animation.start()
    return () => animation.stop()
  }, [key, progress, reduced])
  return {
    opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }),
  }
}

export type InlineSelectProps = Theme & {
  label: string
  options: readonly string[]
  value: string
  onChange: (choice: string) => void
}

export function InlineSelect({ label, options, value, onChange, ...theme }: InlineSelectProps) {
  const c = palette(theme)
  const motion = useReveal(value)
  const index = options.indexOf(value)
  function step(n: number) {
    if (options.length) onChange(options[(index + n + options.length) % options.length])
  }
  function arrow(n: number) {
    return (
      <Pressable role="button" disabled={options.length < 2}
        accessibilityLabel={(n < 0 ? 'Previous ' : 'Next ') + label} onPress={() => step(n)}
        style={({ pressed, hovered }: TouchState) => [s.iconButton, { backgroundColor: pressed || hovered ? c.line : c.soft, borderRadius: c.radius }]}>
        <View style={[s.arrow, { borderColor: c.text, marginLeft: -3 * n, transform: [{ rotate: n < 0 ? '-135deg' : '45deg' }] }]} />
      </Pressable>
    )
  }
  return (
    <View style={[s.root, {gap: 10}]}>
      <Text style={[s.label, {color: c.text}]}>{label}</Text>
      <View style={[s.between, { backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, padding: 5, borderRadius: c.radius + 5 }]}>
        {arrow(-1)}
        <Animated.View style={[s.fill, s.center, motion, {gap: 5}]}>
          <Text accessibilityLiveRegion="polite" style={[s.value, {color: c.text, textAlign: 'center'}]}>{value}</Text>
          {options.length <= 8 && (
            <View style={[s.row, {gap: 4}]}>
              {options.map((opt, i) => <View key={opt} style={[s.dot, { backgroundColor: index === i ? c.accent : c.line, width: index === i ? 14 : 5, height: 5 }]} />)}
            </View>
          )}
        </Animated.View>
        {arrow(1)}
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [day, setDay] = useState('Today')
  return (
    <InlineSelect {...theme} label="Delivery" value={day} onChange={setDay}
      options={['Today', 'Tomorrow', 'Saturday', 'Sunday']} />
  )
}

const s = StyleSheet.create({
  root: { width: '100%', maxWidth: 286, gap: 8, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  center: { alignItems: 'center', justifyContent: 'center' },
  fill: { flex: 1, minWidth: 0 },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  value: { fontSize: 15, fontWeight: '500', letterSpacing: -0.25, flexShrink: 1 },
  iconButton: { width: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  arrow: { width: 8, height: 8, borderTopWidth: 2, borderRightWidth: 2, borderRadius: 1 },
  dot: { width: 6, height: 6, borderRadius: 4 },
})
