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
// https://riffui.com/components/live-chart/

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

function usePulse(active: boolean) {
  const reduced = useReducedMotion()
  const [opacity] = useState(() => new Animated.Value(1))
  useEffect(() => {
    if (!active || reduced) {
      opacity.setValue(1)
      return
    }
    const cycle = Animated.loop(Animated.sequence([0.38, 1].map(toValue => Animated.timing(opacity, {
      toValue, duration: 710, easing: Easing.inOut(Easing.sin), isInteraction: false, useNativeDriver: Platform.OS !== 'web',
    }))))
    cycle.start()
    return () => cycle.stop()
  }, [active, opacity, reduced])
  return opacity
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

export type LiveChartProps = Theme & {
  title: string
  values: readonly number[]
  unit?: string
  running: boolean
  onRunningChange: (value: boolean) => void
}

export function LiveChart({ title, values, unit = '', running, onRunningChange, ...theme }: LiveChartProps) {
  const c = palette(theme)
  const data = values.slice(-36)
  const [width, setWidth] = useState(212)
  const origin = 8, plotHeight = 84
  const latest = data[data.length - 1]
  const max = Math.max(1, ...data)
  const step = Math.max(0, width - 18) / Math.max(1, data.length - 1)
  const points = data.map((value, i) => ({
    x: 8 + i * step, y: origin + (1 - Math.max(0, value) / max) * plotHeight,
  }))
  const last = points[points.length - 1]
  const fade = useReveal(latest ?? 0)
  const dot = usePulse(running)
  const format = (value: number) => value.toLocaleString('en-US') + (unit ? ' ' + unit : '')
  return (
    <View style={[card(c), { gap: 8 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ color: c.ink, flex: 1, fontSize: 15, fontWeight: '600' }}>{title}</Text>
        <Pressable role="button" onPress={() => onRunningChange(!running)}
          style={{ minHeight: 44, marginVertical: -8, justifyContent: 'center' }}>
          <View style={{ gap: 6, flexDirection: 'row', alignItems: 'center', backgroundColor: c.soft, paddingVertical: 7, paddingHorizontal: 10, borderRadius: c.radius }}>
            <Animated.View style={{ width: 7, height: 7, borderRadius: 4, opacity: dot, backgroundColor: running ? '#00a877' : c.muted }} />
            <Text style={{ color: c.ink, fontSize: 13, fontWeight: '600' }}>{running ? 'Pause' : 'Start'}</Text>
          </View>
        </Pressable>
      </View>
      <Animated.Text style={[fade, { fontWeight: '700', fontSize: 28, letterSpacing: -1, color: c.ink }]}>
        {latest === undefined ? '–' : format(latest)}
      </Animated.Text>
      <View accessible accessibilityLabel={data.map(format).join(', ')} role="img"
        style={{ height: plotHeight + 20, overflow: 'hidden' }} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
        {[0, 0.5, 1].map(fraction => (
          <View key={fraction} aria-hidden style={{
            position: 'absolute', top: origin + plotHeight * fraction, height: 1, left: 0, right: 0, backgroundColor: c.line,
          }} />
        ))}
        {points.slice(1).map((p, i) => <Stroke key={i} a={points[i]!} b={p} color={c.accent} size={2.7} />)}
        {last && <View style={{
          width: 18, height: 18, position: 'absolute', left: last.x - 9, top: last.y - 9, alignItems: 'center', justifyContent: 'center',
        }}>
          <Animated.View style={{ opacity: Animated.multiply(dot, 0.25), width: 18, height: 18, borderRadius: 9, backgroundColor: c.accent }} />
          <View style={{ position: 'absolute', backgroundColor: c.accent, width: 9, height: 9, borderRadius: 5 }} />
        </View>}
      </View>
      {!!data.length && <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 5 }}>
        <Text style={{ color: c.muted, fontSize: 12 }}>Low {format(Math.min(...data))}</Text>
        <Text style={{ color: c.muted, fontSize: 12 }}>High {format(Math.max(...data))}</Text>
      </View>}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [running, setRunning] = useState(false)
  const [data, append] = useState([32, 38, 42, 30, 39, 61, 43, 35, 38, 40, 35, 27, 38, 45, 38, 52, 48, 41])
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      const sample = Math.round(25 + Math.random() * 35)
      append(series => [...series.slice(1), sample])
    }, 1200)
    return () => clearInterval(id)
  }, [running])
  return <LiveChart {...theme} title="Demo latency" unit="ms" values={data}
    running={running} onRunningChange={setRunning} />
}
