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
// https://riffui.com/components/radar-chart/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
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

export type Reading = { label: string; value: number }

export type RadarChartProps = Theme & {
  title: string
  unit?: string
  selected: number
  onSelect: (index: number) => void
  data: readonly Reading[]
}

export function RadarChart({ title, data: source, selected, onSelect, ...theme }: RadarChartProps) {
  const data = source.slice(0, 6)
  const c = palette(theme)
  const index = Math.max(0, Math.min(data.length - 1, selected))
  const reveal = useReveal(index)
  if (data.length < 3) return <View style={card(c)}><Text style={{ color: c.muted }}>Add at least three scores.</Text></View>
  const count = data.length
  const score = (d: Reading) => Math.max(0, Math.min(100, d.value))
  const point = (i: number, radius: number) => ({
    x: 92 + Number((radius * Math.sin(i / count * 2 * Math.PI)).toFixed(3)),
    y: 92 - Number((radius * Math.cos(i / count * 2 * Math.PI)).toFixed(3)),
  })
  const corners = data.map((d, i) => point(i, 54 * score(d) / 100))
  return (
    <View style={[card(c), { gap: 8 }]}>
      <Text style={{ color: c.ink, fontWeight: '600', fontSize: 16, letterSpacing: -0.5 }}>{title}</Text>
      <Animated.View style={[reveal, { flexDirection: 'row', alignItems: 'center', gap: 5 }]}>
        <Text style={{ color: c.muted, flex: 1, fontSize: 14 }}>{data[index]!.label}</Text>
        <Text style={{ color: c.ink, fontWeight: '700', fontSize: 20 }}>{score(data[index]!)}</Text>
        <Text style={{ color: c.muted, fontSize: 13 }}>/ 100</Text>
      </Animated.View>
      <View role="radiogroup" accessibilityLabel={title} style={{ width: 184, height: 184, alignSelf: 'center' }}>
        <View aria-hidden pointerEvents="none" style={StyleSheet.absoluteFill}>
          {data.map((_, i) => (
            <View key={i} style={StyleSheet.absoluteFill}>
              {[18, 36, 54].map(r => (
                <Stroke key={r} a={point(i, r)} b={point((i + 1) % count, r)} color={c.line} size={1.5} />
              ))}
              <Stroke a={point(i, 0)} b={point(i, 54)} color={index === i ? c.muted : c.line} size={1} />
            </View>
          ))}
          {corners.map((vertex, i) => (
            <Stroke key={i} a={vertex} b={corners[(i + 1) % count]!} color={c.accent} size={2.8} />
          ))}
          {corners.map((vertex, i) => (
            <View key={i} style={{
              position: 'absolute', top: vertex.y - 5, left: vertex.x - 5, width: 10, height: 10,
              borderRadius: 5, borderColor: c.accent, borderWidth: 2, backgroundColor: index === i ? c.ink : c.surface,
            }} />
          ))}
        </View>
        {data.map((d, i) => {
          const label = point(i, 72)
          return (
            <Pressable key={i} role="radio" aria-checked={index === i} onPress={() => onSelect(i)}
              accessibilityLabel={d.label + ', ' + score(d) + ' out of 100'}
              style={{ width: 42, height: 40, alignItems: 'center', justifyContent: 'center', position: 'absolute', left: label.x - 21, top: label.y - 20 }}>
              <Text numberOfLines={1} style={{ color: index === i ? c.ink : c.muted, fontSize: 12, fontWeight: index === i ? '700' : '500' }}>{d.label}</Text>
              {i === index && <View style={{ width: 12, height: 3, borderRadius: 2, bottom: 6, position: 'absolute', backgroundColor: c.accent }} />}
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [index, set] = useState(0)
  const data = [
    { label: 'Pace', value: 93 },
    { label: 'Focus', value: 74 },
    { label: 'Ease', value: 52 },
    { label: 'Form', value: 91 },
    { label: 'Rest', value: 61 },
  ]
  return <RadarChart {...theme} title="Session score" data={data} selected={index} onSelect={set} />
}
