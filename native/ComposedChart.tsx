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
// https://riffui.com/components/composed-chart/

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

export type Reading = { label: string; value: number; overlay: number }

export type ComposedChartProps = Theme & {
  title: string
  unit?: string
  selected: number
  onSelect: (index: number) => void
  data: readonly Reading[]
  primary: string
  secondary: string
}

export function ComposedChart({ title, data, selected, onSelect, unit, primary, secondary, ...theme }: ComposedChartProps) {
  const c = palette(theme)
  const [width, setWidth] = useState(238)
  const origin = 9
  const plotHeight = 98
  const step = width / Math.max(data.length, 1)
  const index = Math.max(0, Math.min(data.length - 1, selected))
  const reveal = useReveal(index)
  const active = data[index]
  if (!active) return <View style={card(c)}><Text style={{ color: c.muted }}>No readings</Text></View>
  const format = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 2 }) + (unit ? ' ' + unit : '')
  const maximum = Math.max(1, ...data.map(d => Math.max(d.value, d.overlay)))
  const points = data.map((d, i) => ({
    x: (i + 0.5) * step, y: origin + plotHeight * (1 - Math.max(0, d.overlay) / maximum),
  }))
  const curve = points
  return (
    <View style={[card(c), { gap: 7 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ fontSize: 15, fontWeight: '600', color: c.ink, flex: 1 }}>{title}</Text>
        <Text style={{ color: c.muted, fontSize: 12 }}>{active.label}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {[primary, secondary].map((label, i) => (
          <View key={i} style={{ flex: 1, gap: 3 }}>
            <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
              <View style={{ width: 9, height: i ? 3 : 9, borderRadius: 2, backgroundColor: i ? c.ink : c.accent }} />
              <Text style={{ flexShrink: 1, color: c.muted, fontSize: 12 }}>{label}</Text>
            </View>
            <Animated.Text style={[reveal, { fontSize: 20, color: c.ink, letterSpacing: -0.5, fontWeight: '700' }]}>
              {format(i ? active.overlay : active.value)}
            </Animated.Text>
          </View>
        ))}
      </View>
      <View style={{ height: plotHeight + 42, overflow: 'hidden' }}
        onLayout={e => setWidth(e.nativeEvent.layout.width)}>
        {[0, 0.5, 1].map(fraction => (
          <View key={fraction} aria-hidden style={{
            position: 'absolute', top: origin + plotHeight * fraction, height: 1, left: 0, right: 0, backgroundColor: c.line,
          }} />
        ))}
        <View aria-hidden style={{ position: 'absolute', left: 0, right: 0, top: origin, height: plotHeight, flexDirection: 'row' }}>
          {data.map((d, i) => <View key={i} style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center' }}>
            <View style={{
              overflow: 'hidden', width: '58%', maxWidth: 29,
              height: (plotHeight * Math.max(0, d.value)) / maximum,
              borderTopLeftRadius: Math.min(7, c.radius), borderTopRightRadius: Math.min(7, c.radius),
            }}>
              <View style={[StyleSheet.absoluteFill, { backgroundColor: c.accent, opacity: index === i ? 1 : 0.4 }]} />
              <View style={{ width: '100%', height: 3, backgroundColor: c.accent }} />
            </View>
          </View>)}
        </View>
        <View aria-hidden pointerEvents="none" style={StyleSheet.absoluteFill}>
          {curve.slice(1).map((end, i) => (
            <Stroke key={i} a={curve[i]!} b={end} size={2.2} color={c.ink} />
          ))}
          {points.map((point, i) => {
            const size = i === index ? 12 : 7
            return size ? <View key={i} style={{
              position: 'absolute', left: point.x - size / 2, top: point.y - size / 2, width: size, height: size,
              borderRadius: size / 2, borderWidth: i === index ? 3.5 : 2, borderColor: c.ink, backgroundColor: c.surface,
            }} /> : null
          })}
        </View>
        <View role="radiogroup" accessibilityLabel={title} style={{ flexDirection: 'row', flex: 1 }}>
          {data.map((d, i) => (
            <Pressable role="radio" key={i} aria-checked={i === index}
              accessibilityLabel={d.label + ', ' + primary + ' ' + format(d.value) + ', ' + secondary + ' ' + format(d.overlay)}
              style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}
              onPress={() => onSelect(i)}>
              <Text style={{ fontSize: 12, color: i === index ? c.ink : c.muted, fontWeight: i === index ? '700' : '400' }}>
                {step < 30 ? d.label.slice(0, 1) : step < 55 ? d.label.slice(0, 3) : d.label}
              </Text>
              <View style={{ width: 10, height: 3, borderRadius: 2, marginTop: 4, backgroundColor: i === index ? c.accent : 'transparent' }} />
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [index, set] = useState(3)
  const readings = [60, 42, 74, 92, 61, 83, 56]
  const data = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label, i) => ({
    label, value: readings[i]!, overlay: [21, 33, 25, 55, 37, 45, 28][i]!,
  }))
  return <ComposedChart {...theme} title="Studio visits" data={data}
    primary="Guests" secondary="Returning" selected={index} onSelect={set} />
}
