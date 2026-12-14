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
// https://riffui.com/components/radio-button-group/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

type TouchState = { pressed: boolean; hovered?: boolean }
// Non-button roles in React Native Web need an explicit Space shortcut.
const spaceKey = Platform.OS === 'web' ? {
  onKeyDown(e: { key: string; repeat?: boolean; currentTarget: { click(): void; tagName: string }; preventDefault(): void }) {
    if (e.key !== ' ' || e.currentTarget.tagName === 'BUTTON') return
    e.preventDefault()
    if (!e.repeat) e.currentTarget.click()
  },
} : {}

type Theme = { accent?: string; dark?: boolean; radius?: number }

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent, radius, dark,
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
    opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.1, 1] }),
  }
}

// Preserve the hue of thin indicators when the accent approaches the surface.
function indicatorColor(hex: string, darkSurface: boolean) {
  if (!/^#[a-f\d]{6}$/i.test(hex)) return hex
  const channels = [1, 3, 5].map(i => {
    const n = parseInt(hex.slice(i, i + 2), 16) / 255
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
  })
  const level = channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
  const target = darkSurface ? Math.max(level, 0.26) : Math.min(level, 0.21)
  if (target === level) return hex
  const end = darkSurface ? 1 : 0
  return '#' + channels.map(n => {
    const linear = n + (end - n) * (target - level) / (end - level)
    const srgb = linear <= 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055
    return Math.round(255 * srgb).toString(16).padStart(2, '0')
  }).join('')
}

export type RadioButtonGroupProps = Theme & {
  label: string
  value: string
  options: readonly string[]
  onChange: (option: string) => void
}

export function RadioButtonGroup({ label, value, options, onChange, ...theme }: RadioButtonGroupProps) {
  const c = palette(theme)
  const reveal = useReveal(value)
  const signal = indicatorColor(c.accent, c.dark)
  return (
    <View role="radiogroup" accessibilityLabel={label} style={s.root}>
      <Text style={[s.label, { color: c.text }]}>{label}</Text>
      <View style={s.grid}>
        {options.map(option => {
          const selected = value === option
          return (
            <Pressable
              key={option} role="radio" {...spaceKey} aria-checked={selected}
              onPress={() => onChange(option)}
              style={({ pressed, hovered }: TouchState) => [s.tile, {
                backgroundColor: pressed || hovered ? c.soft : c.surface, borderRadius: c.radius,
                borderColor: selected ? signal : c.input, outlineColor: c.text,
              }]}
            >
              {selected && (
                <Animated.View style={[StyleSheet.absoluteFill, reveal]}>
                  <View style={[StyleSheet.absoluteFill, {
                    backgroundColor: c.accent, opacity: 0.12, borderRadius: c.radius,
                  }]} />
                </Animated.View>
              )}
              <View style={[s.ring, { borderColor: selected ? signal : c.muted }]}>
                {selected && <Animated.View style={[s.dot, reveal, { backgroundColor: signal }]} />}
              </View>
              <Text style={[s.label, { color: c.text }]}>{option}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [duration, choose] = useState('30 min')
  return (
    <RadioButtonGroup
      {...theme}
      label="Session length"
      options={['15 min', '30 min', '45 min', '1 hour']}
      value={duration}
      onChange={choose}
    />
  )
}

const s = StyleSheet.create({
  root: { width: '100%', maxWidth: 286, gap: 8, alignSelf: 'center' },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  dot: { width: 6, height: 6, borderRadius: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { minHeight: 50, flexBasis: '46%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 8, borderWidth: 1.5, overflow: 'hidden' },
  ring: { width: 15, height: 15, borderRadius: 8, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
})
