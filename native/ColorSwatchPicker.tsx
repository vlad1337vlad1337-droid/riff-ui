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

// Category: Colors
// https://riffui.com/components/color-swatch-picker/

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

// Use black or white text with the stronger contrast against a six-digit hex fill.
function foreground(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const n = parseInt(hex.slice(i, i + 2), 16) / 255
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? '#000' : '#fff'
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

function Swatches({ colors, value, onChange, ...theme }: Theme & {
  colors: readonly string[]; value: string; onChange: (color: string) => void
}) {
  const c = palette(theme)
  const motion = useReveal(value)
  return (
    <View style={[s.row, { flexWrap: 'wrap', justifyContent: 'space-evenly' }]}>
      {colors.map(color => {
        const selected = value.toUpperCase() === color.toUpperCase()
        return (
          <Pressable key={color} role="button" aria-pressed={selected} accessibilityLabel={color}
            onPress={() => onChange(color)} style={({ pressed, hovered }: TouchState) => [s.iconButton, { opacity: pressed ? 0.78 : hovered ? 0.86 : 1 }]}>
            <View style={[s.center, { width: 40, height: 40, borderWidth: 1.5, borderRadius: c.radius + 3, borderColor: selected ? c.text : 'transparent' }]}>
              <View style={[s.center, { backgroundColor: color, borderWidth: 1, borderColor: c.text + '32', width: 33, height: 33, borderRadius: c.radius }]}>
                {selected && <Animated.View style={[s.chipTick, motion, { borderColor: foreground(color), transform: [{ rotate: '45deg' }] }]} />}
              </View>
            </View>
          </Pressable>
        )
      })}
    </View>
  )
}

export type ColorSwatchPickerProps = Theme & {
  label: string
  colors: readonly string[]
  value: string
  onChange: (color: string) => void
}

export function ColorSwatchPicker({ label, colors, value, onChange, ...theme }: ColorSwatchPickerProps) {
  const c = palette(theme)
  return (
    <View style={[s.card, { backgroundColor: c.surface, borderColor: c.line, borderRadius: c.radius + 5 }]}>
      <View style={s.between}>
        <Text style={[s.label, { color: c.text }]}>{label}</Text>
        <Text style={[s.tiny, s.digits, { color: c.muted }]}>{value.toUpperCase()}</Text>
      </View>
      <Swatches {...theme} colors={colors} value={value} onChange={onChange} />
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const accent = palette(theme).accent.toUpperCase()
  const [color, setColor] = useState(accent)
  useEffect(() => setColor(accent), [accent])
  const colors = ['#FF5425', '#FFAF32', '#FFE057', '#24B980', '#29ABDE', '#2C63EA', '#8F62EB', '#E44A94', '#845940', '#92959B', '#34343B', '#141416']
  if (!colors.includes(accent)) colors[0] = accent
  return (
    <ColorSwatchPicker {...theme} label="Accent" value={color} onChange={setColor}
      colors={colors} />
  )
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 312, borderWidth: 1, padding: 12, gap: 10, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  center: { alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  tiny: { fontSize: 12, fontWeight: '500', letterSpacing: -0.15, flexShrink: 1 },
  digits: { fontVariant: ['tabular-nums'] },
  iconButton: { width: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  chipTick: { width: 6, height: 11, borderRightWidth: 2, borderBottomWidth: 2, transform: [{rotate:'45deg'}], marginBottom: 3 },
})
