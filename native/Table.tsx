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
// https://riffui.com/components/table/

import { useEffect, useMemo, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, Text, View } from 'react-native'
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

export type Cell = string | number

export type TableProps = Theme & {
  caption: string
  columns: readonly string[]
  rows: readonly (readonly Cell[])[]
  onRowPress?: (row: readonly Cell[]) => void
}

export function Table({ caption, columns, rows, onRowPress, ...theme }: TableProps) {
  const c = palette(theme)
  const [sort, setSort] = useState({ column: -1, direction: 1 })
  const reveal = useReveal(sort.column + ':' + sort.direction)
  const ordered = useMemo(() => {
    if (sort.column < 0 || sort.column >= columns.length) return rows
    return [...rows].sort((a, b) => {
      const first = a[sort.column] ?? ''
      const second = b[sort.column] ?? ''
      const compare = typeof first === 'number' && typeof second === 'number'
        ? first - second
        : String(first).localeCompare(String(second))
      return compare * sort.direction
    })
  }, [columns.length, rows, sort])
  return (
    <View style={[card(c), { padding: 0, gap: 0, overflow: 'hidden' }]}>
      <Text style={{ color: c.ink, fontWeight: '700', fontSize: 17, padding: 14, letterSpacing: -0.5 }}>{caption}</Text>
      <View style={{ flexDirection: 'row', backgroundColor: c.soft, paddingHorizontal: 10 }}>
        {columns.map((name, i) => {
          const active = sort.column === i
          const direction = active ? -sort.direction : 1
          return (
            <Pressable key={i} role="button"
              accessibilityLabel={name + (active ? (sort.direction > 0 ? ', ascending' : ', descending') : ', sort')}
              onPress={() => setSort({ column: i, direction })}
              style={{ flex: i ? 1 : 1.24, flexDirection: 'row', alignItems: 'center', justifyContent: i ? 'flex-end' : 'flex-start', minHeight: 44, padding: 3, gap: 5 }}>
              <Text style={{ color: active ? c.ink : c.muted, fontSize: 12, fontWeight: '600', flexShrink: 1 }}>{name}</Text>
              <View aria-hidden style={{
                width: 6, height: 6, borderTopWidth: 1.5, borderRightWidth: 1.5,
                borderColor: active ? c.ink : c.muted, transform: [{ rotate: active && sort.direction > 0 ? '-45deg' : '135deg' }],
              }} />
              {active && <View style={{ position: 'absolute', bottom: 1, height: 3, width: 18, backgroundColor: c.accent, borderRadius: 2 }} />}
            </Pressable>
          )
        })}
      </View>
      <Animated.View style={reveal}>
        {ordered.map((row, i) => {
          const cells = columns.map((_, j) => (
            <Text key={j} style={{
              color: c.ink, fontSize: 13, fontVariant: ['tabular-nums'], fontWeight: j ? '400' : '600',
              flex: j ? 1 : 1.24, textAlign: j ? 'right' : 'left', paddingHorizontal: 3,
            }}>{row[j] ?? '–'}</Text>
          ))
          const label = columns.map((name, j) => name + ' ' + (row[j] ?? '–')).join(', ')
          const style: ViewStyle = {
            minHeight: 44, paddingHorizontal: 10, paddingVertical: 7, flexDirection: 'row',
            alignItems: 'center', borderTopWidth: i ? 1 : 0, borderColor: c.line,
          }
          return onRowPress ?
            <Pressable key={i} role="button" onPress={() => onRowPress(row)}
              style={({ pressed }) => [style, { backgroundColor: pressed ? c.soft : c.surface }]}>{cells}</Pressable> :
            <View key={i} accessible accessibilityLabel={label} style={style}>{cells}</View>
        })}
        {!ordered.length && <Text style={{ padding: 16, color: c.muted }}>No rows</Text>}
      </Animated.View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  return <Table {...theme}
    caption="Top releases" columns={['Title', 'Plays', 'Saves']}
    rows={[['Drift', 1402, 87], ['Alpine', 918, 123], ['Bloom', 806, 64]]}
  />
}
