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

// Category: Colors
// https://riffui.com/components/color-slider/

import { useEffect, useRef, useState } from 'react'
import { Platform, StyleSheet, Text, View, type PointerEvent, type GestureResponderEvent, type ViewStyle, type LayoutChangeEvent } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent, radius,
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

const web = Platform.OS === 'web'
const clamp = (n: number, max = 1) => Math.min(max, Math.max(0, n))

// Capture one pointer so the gesture can finish outside the track.
function useDrag(change: (x: number, y: number) => void, both = false) {
  const size = useRef({ width: 0, height: 0 })
  const start = useRef<{ x: number; y: number; id: number | string } | null>(null)
  function move(x: number, y: number, id: number | string) {
    const origin = start.current
    const { width, height } = size.current
    if (!origin || origin.id !== id || !width || !height) return
    change(clamp((x - origin.x) / width), clamp((y - origin.y) / height))
  }
  const measure = {
    onLayout: ({ nativeEvent }: LayoutChangeEvent) => { size.current = nativeEvent.layout },
    style: web ? { touchAction: both ? 'none' : 'pan-y', userSelect: 'none' } as ViewStyle : undefined,
  }
  if (web) return { ...measure,
    onPointerDown(e: PointerEvent) {
      const p = e.nativeEvent
      if (!p.isPrimary || p.button !== 0) return
      const el = e.currentTarget as unknown as { setPointerCapture?(id: number): void }
      el.setPointerCapture?.(p.pointerId)
      start.current = { x: p.clientX - p.offsetX, y: p.clientY - p.offsetY, id: p.pointerId }
      move(p.clientX, p.clientY, p.pointerId)
    },
    onPointerMove({ nativeEvent: p }: PointerEvent) { move(p.clientX, p.clientY, p.pointerId) },
    onPointerUp({ nativeEvent: p }: PointerEvent) { if (p.pointerId === start.current?.id) start.current = null },
    onPointerCancel() { start.current = null },
  }
  return { ...measure,
    onStartShouldSetResponder: () => true,
    onResponderGrant({ nativeEvent: e }: GestureResponderEvent) {
      start.current = { x: e.pageX - e.locationX, y: e.pageY - e.locationY, id: e.identifier }
      move(e.pageX, e.pageY, e.identifier)
    },
    onResponderMove({ nativeEvent: e }: GestureResponderEvent) { move(e.pageX, e.pageY, e.identifier) },
    onResponderRelease() { start.current = null },
    onResponderTerminate() { start.current = null },
  }
}

function keys(actions: Record<string, () => void>) {
  if (!web) return {}
  return { onKeyDown(e: { key: string; preventDefault(): void }) {
    if (!Object.prototype.hasOwnProperty.call(actions, e.key)) return
    e.preventDefault()
    actions[e.key]()
  } }
}

const rainbow = web ? { backgroundImage: 'linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)' } as ViewStyle : null
const steps = Array.from({length: 120}, (_, i) => 'hsl(' + i * 3 + ', 100%, 50%)')

function Spectrum({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  const hue = clamp(value, 360)
  const change = (n: number) => onChange(Math.round(clamp(n, 360)))
  const drag = useDrag(x => change(x * 360))
  const up = () => change(hue + 1)
  const down = () => change(hue - 1)
  return (
    <View {...drag} {...keys({ ArrowLeft: down, ArrowDown: down, ArrowRight: up, ArrowUp: up, Home: () => change(0), End: () => change(360) })}
      role="slider" accessible tabIndex={0} accessibilityLabel={label} aria-valuenow={hue}
      aria-valuemin={0} aria-valuemax={360} aria-valuetext={hue + ' degrees'}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={e => e.nativeEvent.actionName === 'increment' ? up() : down()}
      style={[s.slider, drag.style]}>
      <View style={[s.rail, rainbow]}>
        {!web && steps.map(color => <View key={color} style={{ flex: 1, backgroundColor: color }} />)}
      </View>
      <View style={[s.knob, {
        left: `${hue / 3.6}%`, marginLeft: -11.5, backgroundColor: 'hsl(' + hue + ',100%,50%)',
      }]}>
        <View style={s.ring} />
      </View>
    </View>
  )
}

export type ColorSliderProps = Theme & {
  label: string
  value: number
  onChange: (hue: number) => void
}

export function ColorSlider({ label, value, onChange, ...theme }: ColorSliderProps) {
  const c = palette(theme)
  const hue = clamp(value, 360)
  return (
    <View style={[s.card, { backgroundColor: c.surface, borderColor: c.line, borderRadius: c.radius + 4, padding: 18, gap: 6 }]}>
      <View style={s.between}>
        <Text style={[s.label, s.fill, { color: c.text }]}>{label}</Text>
        <View style={[s.sample, { backgroundColor: 'hsl(' + hue + ',100%,50%)' }]} />
        <Text style={[s.value, s.digits, { color: c.text }]}>{Math.round(hue)}°</Text>
      </View>
      <Spectrum label={label} value={value} onChange={onChange} />
      <View style={s.between}>
        {[0, 90, 180, 270, 360].map(n => (
          <Text key={n} style={[s.tiny, { color: c.muted }]}>{n}°</Text>
        ))}
      </View>
    </View>
  )
}

function accentHue(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
  const max = Math.max(r, g, b)
  const span = max - Math.min(r, g, b)
  const sector = !span ? 0 : max === r ? (g - b) / span : max === g ? 2 + (b - r) / span : 4 + (r - g) / span
  return Math.round((sector * 60 + 360) % 360)
}

export function Example(theme: Theme = {}) {
  const { accent } = palette(theme)
  const [hue, setHue] = useState(() => accentHue(accent))
  useEffect(() => setHue(accentHue(accent)), [accent])
  return <ColorSlider {...theme} label="Hue" value={hue} onChange={setHue} />
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 312, borderWidth: 1, padding: 12, gap: 10, alignSelf: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  fill: { flex: 1, minWidth: 0 },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  value: { fontSize: 15, fontWeight: '500', letterSpacing: -0.25, flexShrink: 1 },
  tiny: { fontSize: 12, fontWeight: '500', letterSpacing: -0.15, flexShrink: 1 },
  digits: { fontVariant: ['tabular-nums'] },
  sample: { width: 25, height: 25, borderWidth: 1, borderColor: '#0000001f', borderRadius: 13 },
  slider: { height: 44, justifyContent: 'center', cursor: 'pointer' },
  rail: { height: 22, borderRadius: 14, overflow: 'hidden', flexDirection: 'row', pointerEvents: 'none' },
  knob: { width: 23, height: 23, borderRadius: 13, borderWidth: 2.5, borderColor: '#fff', position: 'absolute', pointerEvents: 'none' },
  ring: { position: 'absolute', left: -3.5, top: -3.5, right: -3.5, bottom: -3.5, borderWidth: 1, borderRadius: 18, borderColor: '#0007' },
})
