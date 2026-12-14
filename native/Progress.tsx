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
// https://riffui.com/components/progress/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Platform, Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native'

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

function useTransition(target: number, reduced: boolean) {
  const [progress] = useState(() => new Animated.Value(target))
  const last = useRef(target)
  useEffect(() => {
    const changed = last.current !== target
    last.current = target
    if (!changed || reduced) return progress.setValue(target)
    const animation = Animated.timing(progress, {
      toValue: target, duration: 230, easing: Easing.out(Easing.cubic), useNativeDriver: false,
    })
    animation.start()
    return () => animation.stop()
  }, [target, reduced, progress])
  return progress
}

export type ProgressProps = Theme & {
  label: string
  value: number
}

export function Progress({
  label, value, accent = '#ff5425', dark = false, radius = 14,
}: ProgressProps) {
  const percent = Number.isFinite(value) ? Math.min(100, Math.max(0, Math.round(value))) : 0
  const reduced = useReducedMotion()
  const fill = useTransition(percent, reduced)
  const width = fill.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] })
  return (
    <View
      accessible
      role="progressbar"
      accessibilityLabel={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      style={styles.container}
    >
      <View style={styles.header}>
        <Text style={[styles.label, { color: dark ? '#fafafa' : '#171717' }]}>{label}</Text>
        <Text style={[styles.percent, { color: dark ? '#bbbbc1' : '#63636a' }]}>{percent}%</Text>
      </View>
      <View style={[styles.track, { borderRadius: radius, backgroundColor: dark ? '#414144' : '#ebebed' }]}>
        <Animated.View style={{
          height: '100%', width, backgroundColor: markColor(accent, dark), borderRadius: radius,
        }} />
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [used, setUsed] = useState(68)
  const color = theme.dark ? '#f5f5f6' : '#191919'
  return (
    <View style={styles.example}>
      <Progress {...theme} label="Storage used" value={used} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color, fontSize: 12, fontVariant: ['tabular-nums'] }}>{used} of 100 GB</Text>
        <Pressable role="button" onPress={() => setUsed(used >= 100 ? 0 : Math.min(used + 8, 100))}
          style={({ pressed }) => ({ minWidth: 78, minHeight: 44, alignItems: 'center', justifyContent: 'center',
            borderRadius: theme.radius ?? 14, backgroundColor: theme.dark ? '#303033' : '#ececef', opacity: pressed ? 0.8 : 1 })}>
          <Text style={{ color, fontSize: 13, fontWeight: '600' }}>{used >= 100 ? 'Clear' : '+8 GB'}</Text>
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  label: { flexShrink: 1, fontSize: 15, fontWeight: '600', letterSpacing: -0.25 },
  percent: { fontSize: 14, fontWeight: '500', fontVariant: ['tabular-nums'] },
  track: { height: 10, overflow: 'hidden' },
  example: { gap: 12, width: 232, maxWidth: '100%' },
})
