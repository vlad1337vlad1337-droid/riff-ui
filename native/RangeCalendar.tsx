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

// Category: Date & time
// https://riffui.com/components/range-calendar/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

type TouchState = { pressed: boolean; hovered?: boolean }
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
  const [progress] = useState(() => new Animated.Value(1))
  const previous = useRef(key)
  useEffect(() => {
    const changed = key !== previous.current
    previous.current = key
    if (!changed || reduced) return progress.setValue(1)
    progress.setValue(0)
    const animation = Animated.timing(progress, {
      toValue: 1, duration: 145, easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    })
    animation.start()
    return () => animation.stop()
  }, [key, progress, reduced])
  return {
    opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }),
  }
}

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function dateLabel(date: Date) {
  return months[date.getMonth()] + ' ' + date.getDate() + ', ' + date.getFullYear()
}

function dayStamp(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12).getTime()
}

type MonthProps = {
  color: ReturnType<typeof palette>
  anchor: Date
  start: Date
  end?: Date | null
  onPick: (date: Date) => void
}

function Month({ color: c, anchor, start, end, onPick }: MonthProps) {
  const page = anchor.getFullYear() * 12 + anchor.getMonth()
  const [cursor, setCursor] = useState(page)
  useEffect(() => { setCursor(page) }, [page])
  const reveal = useReveal(cursor)
  const selected = useReveal(dayStamp(start) + (end ? dayStamp(end) : 0))
  const year = Math.floor(cursor / 12)
  const month = cursor % 12
  const offset = (new Date(year, month, 1, 12).getDay() + 6) % 7
  const count = new Date(year, month + 1, 0, 12).getDate()
  const rows = 6
  const from = dayStamp(start)
  const to = end ? dayStamp(end) : from
  const keys = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
  function arrow(direction: -1 | 1) {
    return (
      <Pressable
        role="button"
        accessibilityLabel={direction === -1 ? 'Previous month' : 'Next month'}
        disabled={direction === -1 ? year <= 1000 && !month : year >= 9999 && month === 11}
        onPress={() => setCursor(n => n + direction)}
        style={({ pressed, hovered }: TouchState) => [s.iconButton, { opacity: pressed ? 0.6 : hovered ? 0.86 : 1 }]}
      >
        <View style={[s.arrow, {
          borderColor: c.text, transform: [{ rotate: direction === -1 ? '-135deg' : '45deg' }],
        }]} />
      </Pressable>
    )
  }
  return (
    <View style={[s.sheet, { backgroundColor: c.surface, borderRadius: c.radius, borderColor: c.line }]}>
      <View style={s.between}>
        {arrow(-1)}
        <Text accessibilityLiveRegion="polite" style={[s.value, { color: c.text }]}>{months[month]} {year}</Text>
        {arrow(1)}
      </View>
      <View style={s.row}>
        {keys.map(label => (
          <Text key={label} style={[s.tiny, s.dayName, { color: c.muted }]}>{label}</Text>
        ))}
      </View>
      <Animated.View style={reveal}>
        {Array.from({ length: rows }, (_, row) => (
          <View key={row} style={s.row}>
            {keys.map((key, column) => {
              const n = row * 7 + column - offset + 1
              const adjacent = n < 1 || n > count
              const date = new Date(year, month, n, 12)
              const stamp = date.getTime()
              const edge = stamp === from || stamp === to
              const active = stamp >= from && stamp <= to
              return (
                <Pressable
                  key={key} role="button" aria-pressed={active}
                  accessibilityLabel={dateLabel(date)}
                  onPress={() => onPick(date)}
                  style={({ pressed, hovered }: TouchState) => [s.cell, {
                    borderRadius: c.radius, outlineColor: c.text, outlineOffset: -2,
                    backgroundColor: !active && (pressed || hovered) ? c.soft : 'transparent',
                  }]}
                >
                  {active && from !== to && (
                    <View style={[s.span, {
                      backgroundColor: c.accent, left: stamp === from ? '50%' : 0,
                      right: stamp === to ? '50%' : 0,
                    }]} />
                  )}
                  {edge && <Animated.View style={[s.end, selected, { backgroundColor: c.accent, borderRadius: c.radius }]} />}
                  <Text style={[s.day, s.digits, { color: edge ? foreground(c.accent) : adjacent && !active ? c.muted : c.text }]}>
                    {date.getDate()}
                  </Text>
                </Pressable>
              )
            })}
          </View>
        ))}
      </Animated.View>
    </View>
  )
}

export type DateRange = { start: Date; end: Date | null }

function ordered(first: Date, last: Date): DateRange {
  return dayStamp(first) <= dayStamp(last)
    ? { start: first, end: last }
    : { start: last, end: first }
}

export type RangeCalendarProps = Theme & {
  value: DateRange
  onChange: (range: DateRange) => void
}

export function RangeCalendar({ value, onChange, ...theme }: RangeCalendarProps) {
  const c = palette(theme)
  const { start, end } = value
  const summary = end ? dateLabel(start) + ' – ' + dateLabel(end) : 'Choose the end date'
  return (
    <View style={[s.root, { maxWidth: 312 }]}>
      <Text accessibilityLiveRegion="polite" style={[s.label, { color: c.text }]}>{summary}</Text>
      <Month
        color={c}
        anchor={end ?? start} start={start} end={end}
        onPick={day => onChange(end ? { start: day, end: null } : ordered(start, day))}
      />
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [range, setRange] = useState<DateRange>({
    start: new Date(2026, 5, 12, 12),
    end: new Date(2026, 5, 18, 12),
  })
  return <RangeCalendar {...theme} value={range} onChange={setRange} />
}

const s = StyleSheet.create({
  root: { width: '100%', maxWidth: 286, gap: 8, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  value: { fontSize: 15, fontWeight: '500', letterSpacing: -0.25, flexShrink: 1 },
  tiny: { fontSize: 12, fontWeight: '500', letterSpacing: -0.15, flexShrink: 1 },
  digits: { fontVariant: ['tabular-nums'] },
  iconButton: { width: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  arrow: { width: 8, height: 8, borderTopWidth: 2, borderRightWidth: 2, borderRadius: 1 },
  sheet: { width: '100%', paddingHorizontal: 7, paddingBottom: 8, borderWidth: 1 },
  cell: { flex: 1, height: 36, alignItems: 'center', justifyContent: 'center' },
  dayName: { flex: 1, textAlign: 'center', paddingBottom: 6 },
  day: { fontWeight: '600', fontSize: 13 },
  span: { position: 'absolute', height: 30, opacity: 0.17 },
  end: { position: 'absolute', width: '100%', maxWidth: 31, height: 31 },
})
