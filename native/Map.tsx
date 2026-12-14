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
// https://riffui.com/components/map/

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import type { ViewStyle } from 'react-native'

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

function inkOn(hex: string) {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? '#000' : '#fff'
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
      media.addEventListener?.('change', update)
      return () => media.removeEventListener?.('change', update)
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
    opacity: amount.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
    transform: [{ translateY: amount.interpolate({ inputRange: [0, 1], outputRange: [5, 0] }) }],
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

export type Landmark = Point & { label: string }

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
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
          width: 44, height: 44, borderRadius: c.radius, alignItems: 'center', justifyContent: 'center',
          backgroundColor: pressed || hovered ? c.line : c.soft, opacity: disabled ? 0.4 : 1,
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

export type MapProps = Theme & {
  places: readonly Landmark[]
  selected: number
  onSelect: (index: number) => void
}

export function Map({ places, selected, onSelect, ...theme }: MapProps) {
  const c = palette(theme)
  const [zoom, setZoom] = useState(1)
  const [width, setWidth] = useState(196)
  const active = places[selected]
  const reveal = useReveal(selected + ':' + zoom)
  const height = 162
  const base = c.dark ? '#24423c' : '#d1ebd2'
  const tree = c.dark ? '#345c51' : '#b4dab9'
  const river = c.dark ? '#376480' : '#9ccce5'
  const path = c.dark ? '#859984' : '#fffdef'
  const clamp = (n: number) => Math.max(0, Math.min(1, n))
  function locate(p: Point) {
    const axis = (v: number, size: number, center: number) => {
      const room = size - 48
      const shift = (zoom - 1) * room
      return 24 + room * zoom * v / 100 - shift * clamp((center / 100 * zoom - 0.5) / (zoom - 1 || 1))
    }
    return { x: axis(p.x, width, active?.x ?? 50), y: axis(p.y, height, active?.y ?? 50) }
  }
  function trail(points: number[][], color: string, thickness: number) {
    const vertices = points.map(pair => locate({ x: pair[0]!, y: pair[1]! }))
    return vertices.slice(1).map((b, i) => <Stroke key={i} a={vertices[i]!} b={b} color={color} size={thickness * zoom} />)
  }
  return (
    <View style={[card(c), { padding: 9, gap: 8 }]}>
      <View style={{ overflow: 'hidden', borderRadius: c.radius, height, backgroundColor: base }}
        onLayout={e => setWidth(e.nativeEvent.layout.width)}>
        <View aria-hidden pointerEvents="none" style={StyleSheet.absoluteFill}>
          {Array.from({ length: 42 }, (_, i) => {
            const p = locate({ x: (i * 13) % 147 - 20, y: (i * i * 7) % 139 - 18 })
            const size = zoom * (8 + (i % 5) * 4)
            return <View key={i} style={{
              width: size, height: size, borderRadius: size, backgroundColor: tree,
              position: 'absolute', top: p.y, left: p.x, opacity: i % 2 ? 0.6 : 1,
            }} />
          })}
          {trail([[-42, 0], [8, 24], [33, 54], [55, 60], [71, 86], [98, 103], [143, 107]], river, 18)}
          {trail([[-25, 86], [18, 68], [31, 34], [57, 8], [91, 8], [133, -12]], path, 5)}
          {trail([[17, 134], [18, 68], [42, 84], [84, 55], [128, 58]], path, 6)}
          {trail([[28, -29], [31, 34], [67, 25], [84, 55], [86, 118]], path, 4)}
        </View>
        {places.map((place, i) => {
          const p = locate(place)
          if (p.x < 18 || p.x > width - 18 || p.y < 18 || p.y > height - 18) return null
          return (
            <Pressable key={i} role="button" aria-pressed={i === selected} accessibilityLabel={(i + 1) + ' ' + place.label}
              onPress={() => onSelect(i)} style={{
                position: 'absolute', left: p.x - 22, top: p.y - 22, width: 44, height: 44,
                alignItems: 'center', justifyContent: 'center', zIndex: i === selected ? 1 : 0,
              }}>
              <View style={{
                alignItems: 'center', justifyContent: 'center', width: i === selected ? 36 : 28, height: i === selected ? 36 : 28,
                backgroundColor: i === selected ? c.accent : c.ink, borderRadius: 22, borderWidth: 2, borderColor: c.surface,
              }}>
                <Text style={{ color: i === selected ? inkOn(c.accent) : c.surface, fontSize: 13, fontWeight: '700' }}>{i + 1}</Text>
              </View>
            </Pressable>
          )
        })}
      </View>
      <Stepper theme={theme} label="zoom" value={zoom} min={1} max={2} step={0.5} change={setZoom}>
        <Pressable role="button" disabled={!places.length} accessibilityHint="Next landmark" style={{ minHeight: 44, justifyContent: 'center' }}
          onPress={() => onSelect((selected + 1) % places.length)}>
          <Animated.Text style={[reveal, { color: c.ink, fontWeight: '600', fontSize: 14, textAlign: 'center' }]}>{active?.label}</Animated.Text>
          <Text style={{ color: c.muted, fontSize: 12, textAlign: 'center' }}>{zoom}× · Next →</Text>
        </Pressable>
      </Stepper>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [index, select] = useState(0)
  const places = [
    { label: 'Gate', x: 18, y: 68 }, { label: 'Garden', x: 57, y: 8 },
    { label: 'Café', x: 84, y: 55 },
  ]
  return <Map {...theme} places={places} selected={index} onSelect={select} />
}
