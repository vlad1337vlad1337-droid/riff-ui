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

// Category: Layout
// https://riffui.com/components/resizable/

import { useRef, useState, type ReactNode } from 'react'
import { Platform, Pressable, Text, View } from 'react-native'
import type { ViewStyle, GestureResponderEvent, PointerEvent, DimensionValue } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent, radius, dark,
    ink: dark ? '#fbfbfb' : '#171717',
    muted: dark ? '#bcbcc2' : '#656568',
    surface: dark ? '#202022' : '#fff',
    soft: dark ? '#333335' : '#f3f3f5',
    line: dark ? '#3d3d40' : '#e8e8eb',
  }
}

function card(c: ReturnType<typeof palette>): ViewStyle {
  return {
    width: '100%', maxWidth: 312, alignSelf: 'center', backgroundColor: c.surface,
    borderRadius: c.radius, borderColor: c.line, borderWidth: 1, padding: 16, gap: 14,
  }
}

function Stepper({ theme, value, min, max, step = 1, change, label, children }: {
  theme: Theme; value: number; min: number; max: number; step?: number
  change: (value: number) => void; label: string; children: ReactNode
}) {
  const c = palette(theme)
  const button = (direction: 1 | -1) => {
    const disabled = direction > 0 ? value >= max : value <= min
    return (
      <Pressable role="button" disabled={disabled}
        accessibilityLabel={(direction > 0 ? 'Increase ' : 'Decrease ') + label}
        onPress={() => change(Math.max(min, Math.min(max, value + direction * step)))}
        style={({ pressed }) => ({
          width: 44, height: 44, borderRadius: c.radius, alignItems: 'center', justifyContent: 'center',
          backgroundColor: pressed ? c.line : c.soft, opacity: disabled ? 0.4 : 1,
        })}>
        <View aria-hidden style={{ width: 14, height: 2, borderRadius: 2, backgroundColor: c.ink }} />
        {direction > 0 && <View aria-hidden style={{ position: 'absolute', width: 2, height: 14, borderRadius: 2, backgroundColor: c.ink }} />}
      </Pressable>
    )
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {button(-1)}
      <View aria-live="polite" style={{ flex: 1, alignItems: 'center' }}>{children}</View>
      {button(1)}
    </View>
  )
}

export type ResizableProps = Theme & {
  first: ReactNode
  second: ReactNode
  split: number
  onChange: (percent: number) => void
  height?: number
}

export function Resizable({ first, second, split, onChange, height = 140, ...theme }: ResizableProps) {
  const c = palette(theme)
  const [width, setWidth] = useState(0)
  const [dragging, setDragging] = useState(false)
  const clamp = (n: number) => Math.min(80, Math.max(20, Math.round(n)))
  const percent = clamp(split)
  const cursor = useRef<{ x: number; start: number } | null>(null)
  function start(x: number) {
    cursor.current = { x, start: percent }
    setDragging(true)
  }
  function move(x: number) {
    if (cursor.current && width) onChange(clamp(cursor.current.start + (x - cursor.current.x) * 100 / width))
  }
  function release() {
    cursor.current = null
    setDragging(false)
  }
  const pointer = Platform.OS === 'web' ? {
    onKeyDown(e: { key: string; preventDefault(): void }) {
      const shifts: Record<string, number> = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, Home: -100, End: 100 }
      const step = shifts[e.key]
      if (typeof step !== 'number') return
      e.preventDefault()
      onChange(clamp(percent + step))
    },
    onPointerDown(e: PointerEvent) {
      if (e.nativeEvent.button !== 0 || !e.nativeEvent.isPrimary) return
      const handle = e.currentTarget as unknown as { setPointerCapture?: (id: number) => void }
      handle.setPointerCapture?.(e.nativeEvent.pointerId)
      start(e.nativeEvent.clientX)
    },
    onPointerMove: (e: PointerEvent) => { if (e.nativeEvent.isPrimary) move(e.nativeEvent.clientX) },
    onPointerUp: release, onPointerCancel: release, onLostPointerCapture: release,
  } : {
    onStartShouldSetResponder: () => true,
    onResponderGrant: (e: GestureResponderEvent) => start(e.nativeEvent.pageX),
    onResponderMove: (e: GestureResponderEvent) => move(e.nativeEvent.pageX),
    onResponderRelease: release, onResponderTerminate: release,
  }
  return (
    <View style={[card(c), { padding: 10, gap: 10 }]}>
      <View onLayout={e => setWidth(e.nativeEvent.layout.width)}
        style={{ height, flexDirection: 'row', overflow: 'hidden', borderRadius: c.radius }}>
        <View style={{ flex: percent, overflow: 'hidden', backgroundColor: c.soft }}>{first}</View>
        <View style={{ flex: 100 - percent, overflow: 'hidden', backgroundColor: c.line }}>{second}</View>
        <View {...pointer} role="slider" accessible tabIndex={0} accessibilityLabel="Left pane width"
          accessibilityValue={{ min: 20, max: 80, now: percent, text: percent + '%' }}
          aria-valuemin={20} aria-valuemax={80} aria-valuenow={percent} aria-valuetext={percent + '%'}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={e => onChange(clamp(percent + (e.nativeEvent.actionName === 'increment' ? 5 : -5)))}
          style={[{
          outlineOffset: -3, outlineColor: c.ink, borderRadius: 12, height: '100%', width: 44, position: 'absolute', marginLeft: -22, left: (percent + '%') as DimensionValue,
          alignItems: 'center', justifyContent: 'center',
        }, Platform.OS === 'web' ? { cursor: 'col-resize', touchAction: 'none' } as unknown as ViewStyle : null]}>
          <View pointerEvents="none" style={{ height: '100%', width: 3, backgroundColor: c.surface, position: 'absolute' }} />
          <View pointerEvents="none" style={{
            width: 24, height: 42, borderRadius: 15, backgroundColor: c.surface, justifyContent: 'center', alignItems: 'center',
          }}>
            <View style={{ width: 4, height: 22, borderRadius: 2, backgroundColor: dragging ? c.accent : c.ink }} />
          </View>
        </View>
      </View>
      <Stepper theme={theme} value={percent} min={20} max={80} step={10} change={onChange} label="left pane">
        <Text style={{ color: c.ink, fontSize: 14, fontWeight: '600' }}>{percent} / {100 - percent}</Text>
      </Stepper>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [split, setSplit] = useState(56)
  const c = palette(theme)
  const pane = (color: string, vertical: boolean) => (
    <View style={{ flex: 1, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
      {Array.from({ length: 10 }, (_, i) => (
        <View key={i} style={{
          width: vertical ? 75 - 6 * i : 14 + i * 7, height: vertical ? 130 - 9 * i : 16 + 10 * i,
          borderRadius: 52, borderWidth: 1.5, borderColor: '#fff', position: 'absolute',
          transform: [{ rotate: (vertical ? -35 : 40) + 'deg' }, { translateY: 2 * i }],
        }} />
      ))}
    </View>
  )
  return <Resizable {...theme} split={split} onChange={setSplit} first={pane(c.accent, true)} second={pane('#6951cb', false)} />
}
