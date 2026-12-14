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

// Category: Feedback
// https://riffui.com/components/progress-circle/

import { useEffect, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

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

function Action({ label, press, theme }: { label: string; press: () => void; theme: Theme }) {
  const c = palette(theme)
  return (
    <Pressable role="button" onPress={press} style={({ pressed }) => ({
      minHeight: 44, minWidth: 112, paddingHorizontal: 16, alignSelf: 'center', justifyContent: 'center',
      borderRadius: c.radius, backgroundColor: c.ink, opacity: pressed ? 0.8 : 1,
    })}>
      <Text style={{ color: c.surface, fontSize: 14, fontWeight: '600', textAlign: 'center' }}>{label}</Text>
    </Pressable>
  )
}

export type ProgressCircleProps = Theme & {
  value: number
  label: string
  size?: number
}

export function ProgressCircle({ value, label, size = 148, ...theme }: ProgressCircleProps) {
  const c = palette(theme)
  const percent = Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : 0
  const diameter = Math.max(104, Math.min(196, Math.round(size)))
  const progress = useTween(percent, 340)
  return (
    <View role="progressbar" accessible accessibilityLabel={label}
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}
      style={{ width: diameter, height: diameter, alignItems: 'center', justifyContent: 'center' }}>
      {Array.from({ length: 50 }, (_, i) => {
        const angle = 2 * Math.PI * i / 50
        const reach = diameter * 0.44
        const width = diameter * 0.028
        const height = diameter * 0.108
        return (
          <View key={i} style={{
            position: 'absolute', width, height, borderRadius: c.radius, backgroundColor: c.line,
            left: (diameter - width) / 2 + Number((reach * Math.sin(angle)).toFixed(3)),
            top: (diameter - height) / 2 - Number((reach * Math.cos(angle)).toFixed(3)),
            transform: [{ rotate: angle + 'rad' }],
          }}>
            <Animated.View style={[StyleSheet.absoluteFill, {
              borderRadius: c.radius, backgroundColor: c.accent,
              opacity: progress.interpolate({ inputRange: [2 * i, 2 * i + 2], outputRange: [0, 1], extrapolate: 'clamp' }),
            }]} />
          </View>
        )
      })}
      <Text style={{ color: c.ink, fontWeight: '700', fontSize: diameter * 0.18, letterSpacing: -1.15 }}>{percent}%</Text>
      <Text numberOfLines={1} style={{ maxWidth: '60%', fontSize: 12, color: c.muted }}>{label}</Text>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [percent, set] = useState(70)
  return (
    <View style={{ alignItems: 'center', gap: 14 }}>
      <ProgressCircle {...theme} value={percent} label="Weekly goal" />
      <Action label={percent === 100 ? 'Start over' : 'Add 10%'} press={() => set(percent === 100 ? 0 : Math.min(percent + 10, 100))} theme={theme} />
    </View>
  )
}
