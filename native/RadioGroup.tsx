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
// https://riffui.com/components/radio-group/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Platform, Animated, Pressable, StyleSheet, Text, View } from 'react-native'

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

function useSpring(target: number, reduced: boolean) {
  const [position] = useState(() => new Animated.Value(target))
  const last = useRef(target)
  useEffect(() => {
    const changed = last.current !== target
    last.current = target
    if (!changed || reduced) return position.setValue(target)
    const animation = Animated.spring(position, {
      toValue: target, stiffness: 390, damping: 27, mass: 0.76, overshootClamping: true,
      useNativeDriver: Platform.OS !== 'web',
    })
    animation.start()
    return () => animation.stop()
  }, [target, reduced, position])
  return position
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

export type RadioGroupProps = Theme & {
  label: string
  options: readonly string[]
  value: string
  onChange: (value: string) => void
}

function Dot({ checked, accent, reduced }: { checked: boolean; accent: string; reduced: boolean }) {
  const progress = useSpring(checked ? 1 : 0, reduced)
  const scale = progress.interpolate({ inputRange: [0, 0.8, 1], outputRange: [0, 1.14, 1], extrapolate: 'clamp' })
  return <Animated.View style={[styles.dot, { backgroundColor: accent, opacity: progress, transform: [{ scale }] }]} />
}

export function RadioGroup({
  label, options, value, onChange, accent = '#ff5425', dark = false, radius = 14,
}: RadioGroupProps) {
  const reduced = useReducedMotion()
  const color = dark ? '#fafafa' : '#171717'
  const signal = indicatorColor(accent, dark)
  return (
    <View role="radiogroup" accessibilityLabel={label} style={styles.group}>
      {options.map(option => {
        const checked = option === value
        return (
          <Pressable
            role="radio" {...spaceKey}
            accessibilityLabel={option}
            aria-checked={checked}
            key={option}
            onPress={() => onChange(option)}
            style={({ pressed, hovered }: TouchState) => [styles.row, {
              borderColor: dark ? '#4b4b50' : '#dfdfe3',
              borderRadius: radius,
              outlineColor: color,
              backgroundColor: pressed || hovered ? color + '0a' : 'transparent',
            }]}
          >
            {checked && <View style={[StyleSheet.absoluteFillObject, {
              borderRadius: Math.max(0, radius - 1), backgroundColor: accent, opacity: 0.08,
            }]} />}
            <View style={[styles.ring, { borderColor: checked ? signal : dark ? '#898991' : '#808086' }]}>
              <Dot checked={checked} accent={signal} reduced={reduced} />
            </View>
            <Text style={[styles.label, { color }]}>{option}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [sharing, setSharing] = useState('Everyone')
  return (
    <View style={styles.example}>
      <RadioGroup
        {...theme}
        label="Who can view this?"
        options={['Everyone', 'Only me']}
        value={sharing}
        onChange={setSharing}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  row: {
    minHeight: 49, paddingHorizontal: 14, paddingVertical: 10,
    flexDirection: 'row', gap: 10, alignItems: 'center', borderWidth: 1.5,
  },
  ring: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5 },
  label: { fontSize: 15, fontWeight: '500', flexShrink: 1, letterSpacing: -0.2 },
  example: { width: 216, maxWidth: '100%' },
})
