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
// https://riffui.com/components/checkbox/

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

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722
}

export type CheckboxProps = Theme & {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
}

export function Checkbox({
  label, checked, onChange, disabled = false,
  accent = '#ff5425', dark = false, radius = 14,
}: CheckboxProps) {
  const reduced = useReducedMotion()
  const level = luminance(accent)
  const rim = (dark ? level < 0.17 : level > 0.28) ? (dark ? '#bcbcc2' : '#606067') : accent
  const progress = useSpring(checked ? 1 : 0, reduced)
  const scale = progress.interpolate({ inputRange: [0, 0.78, 1], outputRange: [0.35, 1.12, 1] })
  return (
    <Pressable
      role="checkbox" {...spaceKey}
      accessibilityLabel={label}
      aria-checked={checked}
      disabled={disabled}
      onPress={() => onChange(!checked)}
      style={({ pressed, hovered }: TouchState) => [styles.row, { opacity: disabled ? 0.45 : 1, outlineColor: dark ? '#fafafa' : '#171717',
        borderRadius: radius, backgroundColor: !disabled && (pressed || hovered) ? (dark ? '#ffffff0d' : '#00000008') : 'transparent' }]}
    >
      <View style={[styles.box, {
        borderRadius: Math.min(11, radius / 2),
        backgroundColor: checked ? accent : 'transparent',
        borderColor: checked ? rim : dark ? '#85858d' : '#87878e',
      }]}>
        <Animated.View style={{ opacity: progress, transform: [{ scale }] }}>
          <View style={[styles.check, { borderColor: level > 0.179 ? '#000' : '#fff' }]} />
        </Animated.View>
      </View>
      <Text style={[styles.label, { color: dark ? '#fafafa' : '#171717' }]}>{label}</Text>
    </Pressable>
  )
}

export function Example(theme: Theme = {}) {
  const [checked, setChecked] = useState(true)
  return <Checkbox {...theme} label="Remember me" checked={checked} onChange={setChecked} />
}

const styles = StyleSheet.create({
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 11 },
  label: { flexShrink: 1, fontSize: 16, fontWeight: '500', letterSpacing: -0.3 },
  box: {
    width: 23, height: 23, borderWidth: 1.5,
    justifyContent: 'center', alignItems: 'center',
  },
  check: {
    width: 7, height: 12, marginBottom: 3,
    borderRightWidth: 2.3, borderBottomWidth: 2.3, transform: [{ rotate: '45deg' }],
  },
})
