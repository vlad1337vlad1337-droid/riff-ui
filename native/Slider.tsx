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
// https://riffui.com/components/slider/

import * as React from 'react'
import { Platform, StyleSheet, Text, View, type GestureResponderEvent, type PointerEvent, type ViewStyle } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

function colors({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent, radius, dark,
    ink: dark ? '#fafafa' : '#171717',
    muted: dark ? '#bcbcbc' : '#636367',
    surface: dark ? '#202020' : '#fff',
    soft: dark ? '#363639' : '#f1f1f3',
    line: dark ? '#424245' : '#e5e5e7',
  }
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

export type SliderProps = Theme & {
  label: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  suffix?: string
}

const web = Platform.OS === 'web'
const touchStyle = web ? { touchAction: 'pan-y', userSelect: 'none' } as ViewStyle : undefined

function useTrack(value: number, width: number, update: (fraction: number) => void, relative = false) {
  const session = React.useRef<{ x: number; initial: number } | null>(null)
  function start(x: number, localX: number) {
    if (!width) return
    const initial = relative ? value : Math.min(1, Math.max(0, localX / width))
    session.current = { x, initial }
    if (!relative) update(initial)
  }
  function move(x: number) {
    const current = session.current
    if (current && width) update(Math.min(1, Math.max(0, current.initial + (x - current.x) / width)))
  }
  function finish(x?: number) {
    if (x != null) move(x)
    session.current = null
  }
  if (web) return {
    onPointerDown(event: PointerEvent) {
      const e = event.nativeEvent
      if (!e.isPrimary || e.button !== 0) return
      const handle = event.currentTarget as unknown as { setPointerCapture?(id: number): void }
      handle.setPointerCapture?.(e.pointerId)
      start(e.clientX, e.offsetX)
    },
    onPointerMove({ nativeEvent: e }: PointerEvent) { if (e.isPrimary) move(e.clientX) },
    onPointerUp({ nativeEvent: e }: PointerEvent) { if (e.isPrimary) finish(e.clientX) },
    onPointerCancel() { finish() },
  }
  return {
    onStartShouldSetResponder: () => true,
    onResponderGrant({ nativeEvent: e }: GestureResponderEvent) { start(e.pageX, e.locationX) },
    onResponderMove({ nativeEvent: e }: GestureResponderEvent) { move(e.pageX) },
    onResponderRelease({ nativeEvent: e }: GestureResponderEvent) { finish(e.pageX) },
    onResponderTerminate() { finish() },
  }
}

function keys(value: number, min: number, max: number, step: number, select: (next: number) => void) {
  if (!web) return {}
  return {
    onKeyDown(e: { key: string; preventDefault(): void }) {
      const next: Record<string, number> = {
        ArrowLeft: value - step, ArrowDown: value - step,
        ArrowUp: value + step, ArrowRight: value + step,
        Home: min, End: max,
      }
      if (typeof next[e.key] !== 'number') return
      e.preventDefault()
      select(next[e.key]!)
    },
  }
}

export function Slider({
  label, value, min = 0, max = 100, step = 1, onChange, suffix = '', ...theme
}: SliderProps) {
  const c = colors(theme)
  const [width, measure] = React.useState(0)
  const end = max > min ? max : min + 1
  const delta = step > 0 ? step : 1
  const current = Math.max(min, Math.min(end, value))
  const fraction = (current - min) / (end - min)
  function select(next: number) {
    const rounded = Number((min + Math.round((next - min) / delta) * delta).toFixed(8))
    onChange(next >= end ? end : Math.min(end, Math.max(min, rounded)))
  }
  const pointer = useTrack(fraction, width, x => select(min + x * (end - min)))
  const count = Math.floor((end - min) / delta)
  return (
    <View style={[styles.card, {
      backgroundColor: c.surface, borderRadius: c.radius, borderColor: c.line,
    }]}>
      <View style={styles.row}>
        <Text style={[styles.title, { color: c.ink }]}>{label}</Text>
        <Text style={[styles.number, { color: c.ink }]}>{current}{suffix}</Text>
      </View>
      <View
        {...pointer} {...keys(current, min, end, delta, select)}
        accessible role="slider" tabIndex={0} accessibilityLabel={label}
        aria-valuemin={min} aria-valuemax={end} aria-valuenow={current} aria-valuetext={current + suffix}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={e => select(current + (e.nativeEvent.actionName === 'increment' ? delta : -delta))}
        onLayout={e => measure(e.nativeEvent.layout.width)}
        style={[styles.control, touchStyle, { outlineColor: c.ink }]}
      >
        <View style={styles.rail}>
          <View style={[styles.track, { backgroundColor: c.line }]} />
          <View style={[styles.track, { backgroundColor: indicatorColor(c.accent, c.dark), width: `${fraction * 100}%` }]} />
          {count > 1 && count <= 12 && Array.from({ length: count - 1 }, (_, i) => (
            <View key={i} style={[styles.dot, {
              left: `${(i + 1) * delta / (end - min) * 100}%`, backgroundColor: c.ink,
            }]} />
          ))}
          <View style={[styles.thumb, {
            left: `${fraction * 100}%`, backgroundColor: c.surface, borderColor: c.ink,
          }]} />
        </View>
      </View>
      <View style={styles.row}>
        <Text style={{ color: c.muted, fontSize: 12 }}>{min}{suffix}</Text>
        <Text style={{ color: c.muted, fontSize: 12 }}>{end}{suffix}</Text>
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [value, set] = React.useState(65)
  return <Slider {...theme} label="Volume" value={value} onChange={set} suffix="%" />
}

const styles = StyleSheet.create({
  card: { width: '100%', maxWidth: 292, padding: 20, borderWidth: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 5 },
  title: { flex: 1, fontSize: 15, fontWeight: '600', letterSpacing: -0.3 },
  number: { fontSize: 19, fontWeight: '700', letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
  control: { height: 48, borderRadius: 10, justifyContent: 'center', cursor: 'pointer' },
  rail: { height: 8, justifyContent: 'center', pointerEvents: 'none' },
  track: { position: 'absolute', width: '100%', height: 8, borderRadius: 4 },
  dot: { position: 'absolute', width: 3, height: 3, marginLeft: -1.5, borderRadius: 2, opacity: 0.6 },
  thumb: { position: 'absolute', width: 24, height: 24, marginLeft: -12, borderWidth: 2, borderRadius: 12 },
})
