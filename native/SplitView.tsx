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

// Category: Navigation
// https://riffui.com/components/split-view/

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

function inkOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? '#000' : '#fff'
}

export type SplitViewProps = Theme & {
  first: React.ReactNode
  second: React.ReactNode
  value: number
  onChange: (percentage: number) => void
  label?: string
  height?: number
}

const web = Platform.OS === 'web'
const touchStyle = web ? { touchAction: 'pan-y', userSelect: 'none', cursor: 'col-resize' } as unknown as ViewStyle : undefined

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

export function SplitView({
  first, second, value, onChange, label = 'Left pane width', height = 186, ...theme
}: SplitViewProps) {
  const c = colors(theme)
  const [width, measure] = React.useState(0)
  const [hover, highlight] = React.useState(false)
  const clamp = (n: number) => Number.isFinite(n) ? Math.round(Math.max(25, Math.min(75, n)) * 10) / 10 : 50
  const percent = clamp(value)
  const change = (n: number) => { if (clamp(n) !== percent) onChange(clamp(n)) }
  const pointer = useTrack(percent / 100, width, ratio => change(ratio * 100), true)
  return (
    <View
      onLayout={event => measure(Math.max(0, event.nativeEvent.layout.width - 2))}
      style={[styles.frame, { height, borderRadius: c.radius, backgroundColor: c.surface, borderColor: c.line }]}
    >
      <View style={{ overflow: 'hidden', width: `${percent}%` }}>{first}</View>
      <View style={{ overflow: 'hidden', flex: 1 }}>{second}</View>
      <View
        {...pointer} {...keys(percent, 25, 75, 5, change)}
        onPointerEnter={() => highlight(true)} onPointerLeave={() => highlight(false)}
        role="slider" accessible tabIndex={0} accessibilityLabel={label}
        aria-valuemin={25} aria-valuemax={75} aria-valuenow={percent} aria-valuetext={percent + '%'}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={e => change(percent + (e.nativeEvent.actionName === 'increment' ? 5 : -5))}
        style={[styles.control, touchStyle, { left: `${percent}%`, outlineColor: c.ink, outlineOffset: -3 }]}
      >
        <View style={[styles.line, { backgroundColor: c.surface }]} />
        <View style={[styles.knob, { backgroundColor: hover ? c.soft : c.surface, borderColor: hover ? c.ink : c.line, borderRadius: c.radius }]}>
          {[-1, 1].map(side => <View key={side} style={[styles.arrow, {
            borderColor: c.ink, transform: [{ rotate: side < 0 ? '-135deg' : '45deg' }],
          }]} />)}
        </View>
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [split, resize] = React.useState(55)
  function pane(left: boolean) {
    const fill = left ? c.accent : c.ink
    const ink = inkOn(fill)
    return (
      <View style={[styles.pane, { backgroundColor: fill }]}>
        {Array.from({ length: 10 }, (_, i) => (
          <View key={i} style={[styles.orbit, {
            borderColor: ink, bottom: -180 + i * 7, left: left ? -45 : undefined, right: left ? undefined : -45, transform: [{ rotate: left ? '-26deg' : '26deg' }],
          }]} />
        ))}
        <Text style={{ fontSize: 11, lineHeight: 14, color: ink, fontWeight: '600', marginBottom: 4 }}>{left ? 'Left' : 'Right'}</Text>
        <Text style={[styles.number, { color: ink }]}>{Math.round(left ? split : 100 - split)}%</Text>
      </View>
    )
  }
  return <SplitView {...theme} first={pane(true)} second={pane(false)} value={split} onChange={resize} />
}

const styles = StyleSheet.create({
  frame: { width: '100%', maxWidth: 312, borderWidth: 1, flexDirection: 'row', overflow: 'hidden' },
  control: { position: 'absolute', top: 0, bottom: 0, width: 44, marginLeft: -22, justifyContent: 'center', alignItems: 'center', cursor: 'pointer' },
  line: { position: 'absolute', height: '100%', width: 2, pointerEvents: 'none' },
  knob: { width: 38, height: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, borderWidth: 1, pointerEvents: 'none' },
  arrow: { width: 7, height: 7, borderRightWidth: 1.8, borderTopWidth: 1.8 },
  pane: { flex: 1, paddingTop: 22, alignItems: 'center', overflow: 'hidden' },
  number: { fontSize: 17, fontWeight: '700', letterSpacing: -0.45, fontVariant: ['tabular-nums'] },
  orbit: { position: 'absolute', width: 330, height: 190, borderRadius: 100, borderWidth: 1.4, opacity: 0.28 },
})
