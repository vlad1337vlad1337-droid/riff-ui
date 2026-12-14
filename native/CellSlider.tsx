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
// https://riffui.com/components/cell-slider/

import { useRef, useState } from 'react'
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

// Use black or white text with the stronger contrast against a six-digit hex fill.
function foreground(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const n = parseInt(hex.slice(i, i + 2), 16) / 255
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? '#000' : '#fff'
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

export type CellSliderProps = Theme & {
  label: string
  value: number
  onChange: (next: number) => void
}

export function CellSlider({ label, value, onChange, ...theme }: CellSliderProps) {
  const c = palette(theme)
  const current = clamp(Math.round(value), 100)
  const drag = useDrag(x => onChange(Math.round(x * 100)))
  const up = () => onChange(clamp(current + 1, 100))
  const down = () => onChange(clamp(current - 1, 100))
  return (
    <View style={[s.card, { backgroundColor: c.surface, borderRadius: c.radius + 5, borderColor: c.line, padding: 16, gap: 5 }]}>
      <View style={s.between}>
        <Text style={[s.label, {color: c.text}]}>{label}</Text>
        <Text style={[s.label, s.digits, {color: c.text}]}>{current}%</Text>
      </View>
      <View {...drag} {...keys({ ArrowUp: up, ArrowRight: up, ArrowLeft: down, ArrowDown: down, Home: () => onChange(0), End: () => onChange(100) })}
        accessible role="slider" accessibilityLabel={label} tabIndex={0} aria-valuenow={current} aria-valuemin={0} aria-valuemax={100}
        aria-valuetext={current + '%'} accessibilityActions={[{name: 'increment'}, {name: 'decrement'}]}
        onAccessibilityAction={e => e.nativeEvent.actionName === 'increment' ? up() : down()}
        style={[s.slider, drag.style]}>
        <View style={[s.rail, { height: 32, backgroundColor: c.soft, borderRadius: c.radius }]}>
          <View style={{ width: `${current}%`, backgroundColor: c.accent }} />
          {[20,40,60,80].map(n => (
            <View key={n} style={[s.dot, { width: 4, height: 4, top: 14, left: `${n}%`, marginLeft: -2,
              opacity: 0.6, backgroundColor: n < current ? foreground(c.accent) : c.muted }]} />
          ))}
        </View>
        <View style={{ position: 'absolute', pointerEvents: 'none', left: `${current}%`, marginLeft: -3,
          width: 6, height: 22, borderWidth: 1, borderColor: c.surface, backgroundColor: c.text, borderRadius: 4 }} />
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [level, setLevel] = useState(68)
  return <CellSlider {...theme} label="Screen brightness" value={level} onChange={setLevel} />
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 312, borderWidth: 1, padding: 12, gap: 10, alignSelf: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  digits: { fontVariant: ['tabular-nums'] },
  dot: { width: 6, height: 6, borderRadius: 4 },
  slider: { height: 44, justifyContent: 'center', cursor: 'pointer' },
  rail: { height: 22, borderRadius: 14, overflow: 'hidden', flexDirection: 'row', pointerEvents: 'none' },
})
