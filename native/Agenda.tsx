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
// https://riffui.com/components/agenda/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

type TouchState = { pressed: boolean; hovered?: boolean }
// Non-button roles in React Native Web need an explicit Space shortcut.
const spaceKey = Platform.OS === 'web' ? {
  onKeyDown(e: { key: string; repeat?: boolean; currentTarget: { click(): void; tagName: string }; preventDefault(): void }) {
    if (e.key !== ' ' || e.currentTarget.tagName === 'BUTTON') return
    e.preventDefault()
    if (!e.repeat) e.currentTarget.click()
  },
} : {}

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
      toValue: 1, duration: 180, easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    })
    animation.start()
    return () => animation.stop()
  }, [key, progress, reduced])
  return {
    opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }),
    transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [4, 0] }) }],
  }
}

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function dateLabel(date: Date) {
  return months[date.getMonth()] + ' ' + date.getDate() + ', ' + date.getFullYear()
}

function dayStamp(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12).getTime()
}

function two(value: number) {
  return String(value).padStart(2, '0')
}

function clock(date: Date) {
  return (date.getHours() % 12 || 12) + ':' + two(date.getMinutes()) + (date.getHours() < 12 ? ' AM' : ' PM')
}

export type AgendaEvent = { start: Date; title: string; detail?: string }
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function shift(stamp: number, delta: number) {
  const date = new Date(stamp)
  date.setDate(date.getDate() + delta)
  return date.getTime()
}

export type AgendaProps = Theme & {
  value: Date
  onChange: (day: Date) => void
  events: readonly AgendaEvent[]
}

export function Agenda({ value, onChange, events, ...theme }: AgendaProps) {
  const c = palette(theme)
  const stamp = dayStamp(value)
  const [first, setFirst] = useState(() => shift(stamp, -2))
  const [expanded, expand] = useState<number | null>(null)
  const reveal = useReveal(stamp)
  useEffect(() => {
    expand(null)
    if (stamp < first || stamp > shift(first, 4)) setFirst(shift(stamp, -2))
  }, [stamp, first])
  const list = events.filter(item => dayStamp(item.start) === stamp)
    .sort((a, b) => a.start.getTime() - b.start.getTime())
  function page(delta: number) {
    return (
      <Pressable
        role="button"
        accessibilityLabel={delta < 0 ? 'Previous five days' : 'Next five days'}
        onPress={() => onChange(new Date(shift(stamp, delta)))}
        style={({ pressed, hovered }: TouchState) => [s.iconButton, { opacity: pressed ? 0.6 : hovered ? 0.86 : 1 }]}
      >
        <View style={[s.arrow, {
          borderColor: c.text, transform: [{ rotate: delta < 0 ? '-135deg' : '45deg' }],
        }]} />
      </Pressable>
    )
  }
  return (
    <View style={[s.card, {
      backgroundColor: c.surface, borderRadius: c.radius + 5, borderColor: c.line, gap: 7, padding: 9,
    }]}>
      <View style={s.between}>
        {page(-5)}
        <Text accessibilityLiveRegion="polite" style={[s.value, { color: c.text }]}>{dateLabel(value)}</Text>
        {page(5)}
      </View>
      <View role="radiogroup" accessibilityLabel="Agenda date" style={s.row}>
        {Array.from({ length: 5 }, (_, i) => {
          const time = shift(first, i)
          const date = new Date(time)
          const active = time === stamp
          const color = active ? foreground(c.accent) : c.text
          const busy = events.some(item => dayStamp(item.start) === time)
          return (
            <Pressable
              key={time} role="radio" {...spaceKey} aria-checked={active}
              accessibilityLabel={weekdays[date.getDay()] + ' ' + date.getDate() + ', ' + months[date.getMonth()]}
              onPress={() => onChange(date)}
              style={({ pressed, hovered }: TouchState) => [s.date, {
                borderRadius: c.radius, opacity: pressed ? 0.7 : hovered ? 0.86 : 1,
                backgroundColor: active ? c.accent : 'transparent',
              }]}
            >
              <Text style={[s.tiny, { color: active ? color : c.muted }]}>{weekdays[date.getDay()]}</Text>
              <Text style={[s.title, s.digits, { color }]}>{date.getDate()}</Text>
              <View style={[s.dot, { width: 4, height: 4, backgroundColor: busy ? active ? color : c.accent : 'transparent' }]} />
            </Pressable>
          )
        })}
      </View>
      <View style={[s.line, { backgroundColor: c.line }]} />
      <Animated.View style={[reveal, { gap: 4, minHeight: 114 }]}>
        {!list.length && <Text style={[s.small, { color: c.muted, padding: 10 }]}>No events for this day.</Text>}
        {list.map((event, index) => {
          const open = expanded === index
          const content = (
            <View style={s.between}>
              <Text style={[s.small, s.digits, { color: c.muted }]}>{clock(event.start)}</Text>
              <Text style={[s.label, s.fill, { color: c.text }]}>{event.title}</Text>
              {!!event.detail && <View style={[s.arrow, {
                borderColor: c.muted, transform: [{ rotate: open ? '-45deg' : '135deg' }],
              }]} />}
            </View>
          )
          if (!event.detail) return <View style={s.event} key={index}>{content}</View>
          return (
            <Pressable
              key={index} role="button" aria-expanded={open}
              onPress={() => expand(open ? null : index)}
              style={[s.event, { borderRadius: c.radius, backgroundColor: open ? c.soft : 'transparent' }]}
            >
              {content}
              {open && <Text style={[s.small, { color: c.muted }]}>{event.detail}</Text>}
            </Pressable>
          )
        })}
      </Animated.View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [day, choose] = useState(() => new Date(2026, 5, 18, 12))
  return (
    <Agenda
      {...theme}
      value={day}
      onChange={choose}
      events={[
        { title: 'Coffee', start: new Date(2026, 5, 17, 9), detail: 'Riverside café' },
        { title: 'Design review', start: new Date(2026, 5, 18, 10), detail: 'Studio A' },
        { title: 'Team lunch', start: new Date(2026, 5, 18, 13), detail: 'Roof terrace' },
        { title: 'Workshop', start: new Date(2026, 5, 20, 15), detail: 'Bring sketches' },
      ]}
    />
  )
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 312, borderWidth: 1, padding: 12, gap: 10, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  fill: { flex: 1, minWidth: 0 },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  value: { fontSize: 15, fontWeight: '500', letterSpacing: -0.25, flexShrink: 1 },
  title: { fontSize: 17, fontWeight: '600', letterSpacing: -0.45, flexShrink: 1 },
  small: { fontSize: 13, lineHeight: 18, flexShrink: 1 },
  tiny: { fontSize: 12, fontWeight: '500', letterSpacing: -0.15, flexShrink: 1 },
  digits: { fontVariant: ['tabular-nums'] },
  line: { height: 1, width: '100%' },
  iconButton: { width: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  arrow: { width: 8, height: 8, borderTopWidth: 2, borderRightWidth: 2, borderRadius: 1 },
  dot: { width: 6, height: 6, borderRadius: 4 },
  date: { flex: 1, minHeight: 65, justifyContent: 'center', alignItems: 'center', gap: 4 },
  event: { paddingVertical: 9, paddingHorizontal: 8, minHeight: 44, justifyContent: 'center', gap: 6 },
})
