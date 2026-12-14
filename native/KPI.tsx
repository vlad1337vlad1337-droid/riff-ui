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

// Category: Charts
// https://riffui.com/components/kpi/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, Text, View } from 'react-native'
import type { ViewStyle } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

// Preserve the chosen hue while keeping small marks distinct from their background.
function markColor(hex: string, dark: boolean) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex
  const rgb = [1, 3, 5].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  const y = 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!
  const limit = dark ? 0.2 : 0.294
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

function useReveal(key: string | number | boolean) {
  const reduced = useReducedMotion()
  const [amount] = useState(() => new Animated.Value(1))
  const prior = useRef(key)
  useEffect(() => {
    const changed = prior.current !== key
    prior.current = key
    if (reduced || !changed) {
      amount.setValue(1)
      return
    }
    amount.setValue(0)
    const anim = Animated.timing(amount, {
      toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web',
    })
    anim.start()
    return () => anim.stop()
  }, [amount, key, reduced])
  return {
    opacity: amount.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1] }),
  }
}

function card(c: ReturnType<typeof palette>): ViewStyle {
  return {
    width: '100%', maxWidth: 312, alignSelf: 'center', backgroundColor: c.surface,
    borderRadius: c.radius, borderColor: c.line, borderWidth: 1, padding: 16, gap: 14,
  }
}

type Point = { x: number; y: number }

// Join two coordinates with a rounded native view, rotating around its midpoint.
function Stroke({ a, b, color, size = 2 }: { a: Point; b: Point; color: string; size?: number }) {
  const dx = b.x - a.x, dy = b.y - a.y
  const length = Math.round((Math.hypot(dx, dy) + size * 0.6) * 1000) / 1000
  return <View style={{
    position: 'absolute', width: length, height: size, borderRadius: size / 2,
    left: (a.x + b.x - length) / 2, top: (a.y + b.y - size) / 2,
    transform: [{ rotate: Math.atan2(dy, dx).toFixed(5) + 'rad' }], backgroundColor: color,
  }} />
}

export type Metric = {
  label: string
  values: readonly number[]
  unit?: string
}

function History({ metric, c }: { metric: Metric; c: ReturnType<typeof palette> }) {
  const [width, setWidth] = useState(180)
  const values = metric.values.slice(-40)
  const lo = Math.min(...values), hi = Math.max(...values)
  const points = values.map((value, i) => ({
    x: 7 + (width - 14) * i / Math.max(1, values.length - 1),
    y: hi === lo ? 35 : 62 - (value - lo) / (hi - lo) * 54,
  }))
  const last = points[points.length - 1]
  return (
    <View aria-hidden onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ height: 70 }}>
      {[8, 35, 62].map(top => <View key={top} style={{ top, height: 1, width: '100%', backgroundColor: c.line, position: 'absolute' }} />)}
      {points.slice(1).map((p, i) => <Stroke key={i} a={points[i]!} b={p} color={c.accent} size={3} />)}
      {last && <View style={{
        position: 'absolute', top: last.y - 6, left: last.x - 6, width: 12, height: 12,
        borderRadius: 6, borderWidth: 3, backgroundColor: c.surface, borderColor: c.ink,
      }} />}
    </View>
  )
}

function showValue(metric: Metric) {
  const value = metric.values[metric.values.length - 1]
  return value == null ? '—' : value + (metric.unit || '')
}

function Selector({ theme, labels, selected, change }: {
  theme: Theme; labels: readonly string[]; selected: number; change: (index: number) => void
}) {
  const c = palette(theme)
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {labels.map((label, i) => (
        <Pressable key={i} role="button" aria-pressed={i === selected} onPress={() => change(i)}
          style={({ pressed }) => ({
            flex: 1, minHeight: 44, padding: 3, alignItems: 'center', justifyContent: 'center',
            backgroundColor: i === selected ? c.ink : c.soft, opacity: pressed ? 0.8 : 1, borderRadius: c.radius,
          })}>
          <Text style={{ textAlign: 'center', fontSize: 13, fontWeight: '600', color: i === selected ? c.surface : c.ink }}>{label}</Text>
        </Pressable>
      ))}
    </View>
  )
}

export type KPIProps = Theme & {
  metric: Metric
  period: string
}

export function KPI({ metric, period, ...theme }: KPIProps) {
  const c = palette(theme)
  const first = metric.values[0], last = metric.values[metric.values.length - 1]
  const delta = !first || last === undefined ? undefined : (last - first) / Math.abs(first) * 100
  const reveal = useReveal(period + metric.label)
  return (
    <Animated.View style={[card(c), reveal, { gap: 9 }]}>
      <Text style={{ color: c.muted, fontWeight: '500', fontSize: 13 }}>{metric.label} · {period}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 9 }}>
        <Text style={{ color: c.ink, fontSize: 31, fontVariant: ['tabular-nums'], fontWeight: '700', letterSpacing: -1.3 }}>{showValue(metric)}</Text>
        {delta !== undefined && <View style={{ paddingVertical: 5, paddingHorizontal: 8, backgroundColor: c.soft, borderRadius: c.radius }}>
          <Text style={{ fontSize: 13, fontWeight: '600', color: c.ink }}>{delta > 0 ? '+' : ''}{delta.toFixed(1)}%</Text>
        </View>}
      </View>
      <History metric={metric} c={c} />
    </Animated.View>
  )
}

export function Example(theme: Theme = {}) {
  const [index, setIndex] = useState(0)
  const periods = ['Week', 'Month']
  const values = index ? [74, 81, 110, 96, 142, 126, 118, 142, 159, 141, 160, 174] : [124, 142, 135, 159, 151, 185, 174]
  return (
    <View style={{ gap: 8, width: '100%', maxWidth: 312 }}>
      <KPI {...theme} metric={{ label: 'Subscribers', values }} period={periods[index]!} />
      <Selector theme={theme} labels={periods} selected={index} change={setIndex} />
    </View>
  )
}
