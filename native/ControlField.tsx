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
// https://riffui.com/components/control-field/

import { useEffect, useState } from 'react'
import { AccessibilityInfo, Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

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

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722
}

export type ControlFieldProps = Theme & {
  label: string
  description?: string
  value: boolean
  onChange: (enabled: boolean) => void
  disabled?: boolean
}

export function ControlField({ label, description, value, onChange, disabled = false, ...theme }: ControlFieldProps) {
  const c = palette(theme)
  const reduced = useReducedMotion()
  const level = luminance(c.accent)
  const needsRim = c.dark ? level < 0.21 : level > 0.29
  const thumb = value && level > 0.29 ? '#161618' : '#fff'
  const [position] = useState(() => new Animated.Value(value ? 18 : 0))
  useEffect(() => {
    const toValue = value ? 18 : 0
    if (reduced) return position.setValue(toValue)
    const animation = Animated.spring(position, {
      toValue, stiffness: 430, damping: 31, useNativeDriver: Platform.OS !== 'web',
    })
    animation.start()
    return () => animation.stop()
  }, [value, reduced, position])
  return (
    <Pressable
      role="switch" {...spaceKey} aria-checked={value}
      disabled={disabled}
      onPress={() => onChange(!value)}
      style={({ pressed, hovered }: TouchState) => [s.card, s.between, {
        backgroundColor: !disabled && (pressed || hovered) ? c.soft : c.surface,
        borderRadius: c.radius, borderColor: c.line, outlineColor: c.text,
        opacity: disabled ? 0.45 : 1,
      }]}
    >
      <View style={[s.fill, { gap: 4 }]}>
        <Text style={[s.label, { color: c.text }]}>{label}</Text>
        {!!description && <Text style={[s.small, { color: c.muted }]}>{description}</Text>}
      </View>
      <View style={[s.track, { backgroundColor: value ? c.accent : c.dark ? '#818185' : '#808086' }]}>
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, {
          opacity: value && needsRim ? 1 : 0, borderWidth: 1, borderRadius: 13, borderColor: c.muted,
        }]} />
        <Animated.View style={[s.thumb, { backgroundColor: thumb, transform: [{ translateX: position }] }]} />
      </View>
    </Pressable>
  )
}

export function Example(theme: Theme = {}) {
  const [enabled, setEnabled] = useState(true)
  return (
    <ControlField
      {...theme}
      label="Auto download"
      description="Save new episodes."
      value={enabled}
      onChange={setEnabled}
    />
  )
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 312, borderWidth: 1, padding: 12, gap: 10, alignSelf: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  fill: { flex: 1, minWidth: 0 },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  small: { fontSize: 13, lineHeight: 18, flexShrink: 1 },
  track: { width: 44, height: 26, padding: 3, borderRadius: 13 },
  thumb: { width: 20, height: 20, borderRadius: 10 },
})
