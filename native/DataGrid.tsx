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

// Category: Display
// https://riffui.com/components/data-grid/

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, Text, View } from 'react-native'
import type { ViewStyle } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  const y = luminance(accent)
  return {
    accent, radius,
    onAccent: y > 0.179 ? '#000' : '#fff',
    selectionEdge: (dark ? y < 0.21 : y > 0.29)
      ? (dark ? '#c1c1c5' : '#606067') : 'transparent', dark,
    ink: dark ? '#fbfbfb' : '#171717',
    muted: dark ? '#bcbcc2' : '#656568',
    surface: dark ? '#202022' : '#fff',
    soft: dark ? '#333335' : '#f3f3f5',
    line: dark ? '#3d3d40' : '#e8e8eb',
  }
}

function luminance(hex: string) {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722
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

export type GridRow = { label: string; values: readonly number[] }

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

export type DataGridProps = Theme & {
  columns: readonly string[]
  rows: readonly GridRow[]
  max?: number
  onChange: (row: number, column: number, value: number) => void
}

export function DataGrid({ columns, rows, max = 99, onChange, ...theme }: DataGridProps) {
  const c = palette(theme)
  const [[r, col], select] = useState<readonly [number, number]>([0, 0])
  const reveal = useReveal(r + ':' + col)
  const current = rows[r]
  const field = columns[col]
  const cell = current?.values[col] ?? 0
  return (
    <View style={[card(c), { padding: 10, gap: 8 }]}>
      <View style={{ flexDirection: 'row', gap: 3, paddingVertical: 5 }}>
        <View style={{ flex: 1.4 }} />
        {columns.map((label, i) => (
          <Text key={i} style={{ flex: 1, color: c.muted, textAlign: 'center', fontSize: 13 }}>{label}</Text>
        ))}
      </View>
      <View style={{ gap: 3 }}>
        {rows.map((row, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
            <Text style={{ flex: 1.4, fontSize: 13, fontWeight: '600', color: c.ink }}>{row.label}</Text>
            {columns.map((column, j) => {
              const active = r === i && col === j
              return (
                <Pressable key={j} role="button" aria-pressed={active}
                  accessibilityLabel={row.label + ', ' + column + ', ' + (row.values[j] ?? 0)}
                  onPress={() => select([i, j])} style={({ pressed }) => ({
                    flex: 1, borderRadius: c.radius / 2, minHeight: 44, alignItems: 'center',
                    justifyContent: 'center', backgroundColor: active ? c.accent : pressed ? c.line : c.soft,
                    borderWidth: 1.5, borderColor: active ? c.selectionEdge : 'transparent', outlineColor: c.ink,
                  })}>
                  <Text style={{ fontSize: 15, fontVariant: ['tabular-nums'], fontWeight: '600', color: active ? c.onAccent : c.ink }}>{row.values[j] ?? 0}</Text>
                </Pressable>
              )
            })}
          </View>
        ))}
      </View>
      {current && field !== undefined && (
        <Stepper theme={theme} value={cell} min={0} max={max} label={current.label + ' ' + field}
          change={n => onChange(r, col, n)}>
          <Animated.Text style={[reveal, { fontSize: 13, color: c.ink, textAlign: 'center' }]}>{current.label} · {field}</Animated.Text>
          <Text style={{ fontWeight: '700', fontSize: 16, color: c.ink }}>{cell}</Text>
        </Stepper>
      )}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [rows, setRows] = useState([
    { label: 'Studio', values: [12, 8, 6] },
    { label: 'Lab', values: [7, 11, 5] },
    { label: 'Loft', values: [8, 3, 10] },
  ])
  return (
    <DataGrid {...theme} columns={['Mon', 'Tue', 'Wed']} rows={rows}
      onChange={(r, col, value) => setRows(prev => prev.map((row, i) => i !== r ? row : {
        ...row, values: row.values.map((n, j) => j === col ? value : n),
      }))} />
  )
}
