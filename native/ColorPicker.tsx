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
// https://riffui.com/components/color-picker/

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

export type HSV = { h: number; s: number; v: number }

// Hue is in degrees, saturation and brightness are percentages.
export function toHex({ h, s, v }: HSV) {
  const channel = (offset: number) => {
    const k = (offset + clamp(h, 360) / 60) % 6
    const n = clamp(v, 100) / 100 * (1 - clamp(s, 100) / 100 * clamp(Math.min(k, 4 - k)))
    return Math.round(n * 255).toString(16).padStart(2, '0')
  }
  return ('#' + channel(5) + channel(3) + channel(1)).toUpperCase()
}

const shades = Array.from({ length: 96 }, (_, i) => i / 95)
const horizontal = web ? { backgroundImage: 'linear-gradient(to right,#fff,#ffffff00)' } as ViewStyle : null
const vertical = web ? { backgroundImage: 'linear-gradient(to bottom,#00000000,#000)' } as ViewStyle : null

function Plane({ label, value, onChange, radius = 14 }: {
  label: string; value: HSV; onChange: (value: HSV) => void; radius?: number
}) {
  const { h, s: sat, v } = value
  const set = (x: number, y: number) => onChange({ h, s: Math.round(clamp(x, 100)), v: Math.round(clamp(y, 100)) })
  const drag = useDrag((x, y) => set(x * 100, (1 - y) * 100), true)
  const controls = keys({
    ArrowLeft: () => set(sat - 1, v), ArrowRight: () => set(sat + 1, v),
    ArrowDown: () => set(sat, v - 1), ArrowUp: () => set(sat, v + 1),
    Home: () => set(0, v), End: () => set(100, v),
  })
  const adjust: Record<string, () => void> = {
    increment: () => set(sat + 1, v), decrement: () => set(sat - 1, v),
    brighter: () => set(sat, v + 1), darker: () => set(sat, v - 1),
  }
  return (
    <View {...drag} {...controls} role="slider" accessible tabIndex={0} accessibilityLabel={label}
      aria-valuenow={sat} aria-valuemin={0} aria-valuemax={100}
      aria-valuetext={Math.round(sat) + '% saturation, ' + Math.round(v) + '% brightness'}
      accessibilityHint="Left and right adjust saturation. Up and down adjust brightness."
      accessibilityActions={[{name: 'increment'}, {name: 'decrement'}, {name: 'brighter', label: 'Brighter'}, {name: 'darker', label: 'Darker'}]}
      onAccessibilityAction={e => adjust[e.nativeEvent.actionName]?.()}
      style={[s.square, drag.style, { borderRadius: radius }]}>
      <View style={[s.plane, { borderRadius: radius, backgroundColor: toHex({ h, s: 100, v: 100 }) }]}>
        <View style={[s.all, { flexDirection: 'row' }, horizontal]}>
          {!web && shades.map(i => <View key={i} style={{ flex: 1, backgroundColor: '#fff', opacity: 1 - i }} />)}
        </View>
        <View style={[s.all, vertical]}>
          {!web && shades.map(i => <View key={i} style={{ flex: 1, backgroundColor: '#000', opacity: i }} />)}
        </View>
      </View>
      <View style={[s.knob, {
        left: `${clamp(sat, 100)}%`, top: `${100 - clamp(v, 100)}%`,
        marginLeft: -11.5, marginTop: -11.5, backgroundColor: toHex(value),
      }]}>
        <View style={s.ring} />
      </View>
    </View>
  )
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
      aria-valuemin={0} aria-valuemax={360} aria-valuetext={Math.round(hue) + ' degrees'}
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

export type ColorPickerProps = Theme & {
  label: string
  value: HSV
  onChange: (next: HSV) => void
}

export function ColorPicker({ label, value, onChange, ...theme }: ColorPickerProps) {
  const c = palette(theme)
  const hex = toHex(value)
  return (
    <View style={[s.card, { backgroundColor: c.surface, borderRadius: c.radius + 6, borderColor: c.line, gap: 14, paddingHorizontal: 17 }]}>
      <View style={[s.between, { gap: 5 }]}>
        <Text style={[s.label, s.fill, { color: c.text }]}>{label}</Text>
        <View style={[s.sample, { backgroundColor: hex, borderColor: c.text + '42' }]} />
        <Text style={[s.small, s.digits, { color: c.text, fontWeight: '600' }]}>{hex}</Text>
      </View>
      <Plane label={label + ' saturation and brightness'} radius={c.radius} value={value} onChange={onChange} />
      <Spectrum label="Hue" value={value.h} onChange={h => onChange({ ...value, h })} />
    </View>
  )
}

function fromHex(hex: string): HSV {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
  const max = Math.max(r, g, b)
  const span = max - Math.min(r, g, b)
  const sector = !span ? 0 : max === r ? (g - b) / span : max === g ? 2 + (b - r) / span : 4 + (r - g) / span
  return { h: (sector * 60 + 360) % 360, s: max ? span * 100 / max : 0, v: max * 100 / 255 }
}

export function Example(theme: Theme = {}) {
  const { accent } = palette(theme)
  const [color, setColor] = useState(() => fromHex(accent))
  useEffect(() => setColor(fromHex(accent)), [accent])
  return <ColorPicker {...theme} label="Fill color" value={color} onChange={setColor} />
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 312, borderWidth: 1, padding: 12, gap: 10, alignSelf: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  fill: { flex: 1, minWidth: 0 },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  small: { fontSize: 13, lineHeight: 18, flexShrink: 1 },
  digits: { fontVariant: ['tabular-nums'] },
  sample: { width: 25, height: 25, borderWidth: 1, borderColor: '#0000001f', borderRadius: 13 },
  slider: { height: 44, justifyContent: 'center', cursor: 'pointer' },
  rail: { height: 22, borderRadius: 14, overflow: 'hidden', flexDirection: 'row', pointerEvents: 'none' },
  knob: { width: 23, height: 23, borderRadius: 13, borderWidth: 2.5, borderColor: '#fff', position: 'absolute', pointerEvents: 'none' },
  ring: { position: 'absolute', left: -3.5, top: -3.5, right: -3.5, bottom: -3.5, borderWidth: 1, borderRadius: 18, borderColor: '#0007' },
  square: { height: 132, justifyContent: 'center', cursor: 'pointer' },
  plane: { ...StyleSheet.absoluteFillObject, overflow: 'hidden', pointerEvents: 'none' },
  all: { ...StyleSheet.absoluteFillObject },
})
