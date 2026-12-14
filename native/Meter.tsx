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
// https://riffui.com/components/meter/

import { useEffect, useState, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import type { ViewStyle, DimensionValue } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

// Preserve the chosen hue while keeping small marks distinct from their background.
function markColor(hex: string, dark: boolean) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex
  const rgb = [1, 3, 5].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  const y = 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!
  const limit = dark ? 0.27 : 0.23
  if (dark ? y >= limit : y <= limit) return hex
  return '#' + rgb.map(c => {
    const v = dark ? c + (1 - c) * (limit - y) / (1 - y) : c * limit / y
    const srgb = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055
    return Math.round(255 * srgb).toString(16).padStart(2, '0')
  }).join('')
}

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent: markColor(accent, dark), radius, dark,
    ink: dark ? '#fbfbfb' : '#171717',
    muted: dark ? '#bcbcc2' : '#656568',
    surface: dark ? '#202022' : '#fff',
    soft: dark ? '#333335' : '#f3f3f5',
    line: dark ? '#3d3d40' : '#e8e8eb',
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
      // Defer OS preference changes so a page with many mounted previews can update safely.
      let timer: ReturnType<typeof setTimeout> | undefined
      const changed = () => {
        if (timer !== undefined) clearTimeout(timer)
        timer = setTimeout(update, 0)
      }
      media.addEventListener?.('change', changed)
      return () => { if (timer !== undefined) clearTimeout(timer); media.removeEventListener?.('change', changed) }
    }
    let active = true
    const handle = (value: boolean) => { if (active) setReduced(value) }
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', handle)
    AccessibilityInfo.isReduceMotionEnabled().then(handle, () => handle(true))
    return () => { active = false; sub.remove() }
  }, [])
  return reduced
}

function useTween(value: number, duration = 220) {
  const reduced = useReducedMotion()
  const [mix] = useState(() => new Animated.Value(value))
  useEffect(() => {
    if (reduced) {
      mix.setValue(value)
      return
    }
    const animation = Animated.timing(mix, {
      toValue: value, duration, easing: Easing.out(Easing.cubic), useNativeDriver: false,
    })
    animation.start()
    return () => animation.stop()
  }, [value, duration, mix, reduced])
  return mix
}

function card(c: ReturnType<typeof palette>): ViewStyle {
  return {
    width: '100%', maxWidth: 312, alignSelf: 'center', backgroundColor: c.surface,
    borderRadius: c.radius, borderColor: c.line, borderWidth: 1, padding: 16, gap: 14,
  }
}

function Stepper({ theme, value, min, max, step = 1, change, label, children }: {
  theme: Theme; value: number; min: number; max: number; step?: number
  change: (value: number) => void; label: string; children: ReactNode
}) {
  const c = palette(theme)
  const button = (direction: 1 | -1) => {
    const disabled = direction > 0 ? value >= max : value <= min
    return (
      <Pressable role="button" disabled={disabled}
        accessibilityLabel={(direction > 0 ? 'Increase ' : 'Decrease ') + label}
        onPress={() => change(Math.max(min, Math.min(max, value + direction * step)))}
        style={({ pressed }) => ({
          width: 44, height: 44, borderRadius: c.radius, alignItems: 'center', justifyContent: 'center',
          backgroundColor: pressed ? c.line : c.soft, opacity: disabled ? 0.4 : 1,
        })}>
        <View aria-hidden style={{ width: 14, height: 2, borderRadius: 2, backgroundColor: c.ink }} />
        {direction > 0 && <View aria-hidden style={{ position: 'absolute', width: 2, height: 14, borderRadius: 2, backgroundColor: c.ink }} />}
      </Pressable>
    )
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {button(-1)}
      <View aria-live="polite" style={{ flex: 1, alignItems: 'center' }}>{children}</View>
      {button(1)}
    </View>
  )
}

export type MeterProps = Theme & {
  label: string
  value: number
  max: number
  target?: number
  unit?: string
}

export function Meter({ label, value, max, target, unit = '', ...theme }: MeterProps) {
  const c = palette(theme)
  const limit = max > 0 ? max : 1
  const ratio = (x: number) => Math.min(1, Math.max(0, x / limit))
  const amount = useTween(ratio(value))
  return (
    <View style={{ width: '100%', gap: 10 }} role="progressbar" aria-valuemin={0} aria-valuemax={limit} aria-valuenow={ratio(value) * limit} accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: limit, now: ratio(value) * limit, text: value + unit }}>
      <Text style={{ color: c.muted, fontWeight: '500', fontSize: 13 }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
        <Text style={{ color: c.ink, letterSpacing: -1.5, fontVariant: ['tabular-nums'], flexShrink: 0, fontSize: 30, fontWeight: '700' }}>{value}{unit}</Text>
        {target !== undefined && <Text style={{ color: c.muted, flexShrink: 1, fontSize: 13 }}>/ {target}{unit} goal</Text>}
      </View>
      <View style={{ height: 54, flexDirection: 'row', gap: 2, alignItems: 'center' }}>
        {Array.from({ length: 28 }, (_, i) => (
          <View key={i} style={{ overflow: 'hidden', flex: 1, height: i % 3 === 0 ? 42 : 34, borderRadius: 6, backgroundColor: c.line }}>
            <Animated.View style={[StyleSheet.absoluteFill, {
              backgroundColor: c.accent, opacity: amount.interpolate({
                inputRange: [i / 28, (i + 1) / 28], outputRange: [0, 1], extrapolate: 'clamp',
              }),
            }]} />
          </View>
        ))}
        {target !== undefined && <View style={{
          position: 'absolute', left: (ratio(target) * 100 + '%') as DimensionValue, width: 3, height: 54,
          marginLeft: -1.5, backgroundColor: c.ink, borderRadius: 2,
        }} />}
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [minutes, setMinutes] = useState(42)
  const c = palette(theme)
  return (
    <View style={card(c)}>
      <Meter {...theme} label="Focus time" unit=" min" max={90} value={minutes} target={60} />
      <Stepper theme={theme} label="minutes" value={minutes} min={0} max={90} step={6} change={setMinutes}>
        <Text style={{ color: c.muted, fontSize: 13 }}>6 min</Text>
      </Stepper>
    </View>
  )
}
