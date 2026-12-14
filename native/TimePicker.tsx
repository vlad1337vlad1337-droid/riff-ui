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
// https://riffui.com/components/time-picker/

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

function two(value: number) {
  return String(value).padStart(2, '0')
}

type ClockProps = {
  color: ReturnType<typeof palette>
  date: Date
  update: (value: Date) => void
}

function Clock({ color: c, date, update }: ClockProps) {
  const hour = date.getHours()
  const minute = date.getMinutes()
  const hourReveal = useReveal(hour % 12)
  const minuteReveal = useReveal(minute)
  function shift(minutes: number) {
    const next = new Date(date.getTime())
    const time = (hour * 60 + minute + minutes + 1440) % 1440
    next.setHours(Math.floor(time / 60), time % 60, 0, 0)
    update(next)
  }
  function column(name: string, value: number, step: number) {
    function button(delta: -1 | 1) {
      return (
        <Pressable
          role="button" accessibilityLabel={(delta > 0 ? 'Increase ' : 'Decrease ') + name}
          onPress={() => shift(step * delta)}
          style={({ pressed, hovered }: TouchState) => [s.adjust, { opacity: pressed ? 0.5 : hovered ? 0.86 : 1 }]}
        >
          <View style={[s.arrow, {
            borderColor: c.text, transform: [{ rotate: delta > 0 ? '-45deg' : '135deg' }],
          }]} />
        </Pressable>
      )
    }
    return (
      <View style={s.fill}>
        {button(1)}
        <View style={[s.face, { backgroundColor: c.soft, borderRadius: c.radius }]}>
          <Animated.Text
            accessibilityLabel={value + ' ' + name}
            style={[s.hour, s.digits, step === 1 ? minuteReveal : hourReveal, { color: c.text }]}
          >{two(value)}</Animated.Text>
        </View>
        {button(-1)}
      </View>
    )
  }
  return (
    <View style={[s.row, { gap: 7 }]}>
      {column('hours', hour % 12 || 12, 60)}
      <Text style={[s.hour, { color: c.muted }]}>:</Text>
      {column('minutes', minute, 1)}
      <View role="radiogroup" accessibilityLabel="Period" style={{ gap: 3 }}>
        {['AM', 'PM'].map((name, i) => {
          const active = Math.floor(hour / 12) === i
          return (
            <Pressable
              key={name} role="radio" {...spaceKey} aria-checked={active}
              onPress={() => { if (!active) shift(720) }}
              style={({ pressed, hovered }: TouchState) => [s.period, {
                borderRadius: c.radius, backgroundColor: active ? c.accent : c.soft, opacity: pressed ? 0.75 : hovered ? 0.86 : 1,
              }]}
            >
              <Text style={[s.label, { color: active ? foreground(c.accent) : c.text }]}>{name}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

export type TimePickerProps = Theme & {
  label: string
  value: Date
  onChange: (value: Date) => void
}

export function TimePicker({ label, value, onChange, ...theme }: TimePickerProps) {
  const c = palette(theme)
  return (
    <View style={[s.card, {
      maxWidth: 270, backgroundColor: c.surface, borderRadius: c.radius + 6, borderColor: c.line, gap: 0,
    }]}>
      <Text style={[s.label, { color: c.text }]}>{label}</Text>
      <Clock color={c} date={value} update={onChange} />
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [time, setTime] = useState(() => new Date(2026, 5, 18, 9, 40))
  return <TimePicker {...theme} label="Alarm time" value={time} onChange={setTime} />
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 312, borderWidth: 1, padding: 12, gap: 10, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  fill: { flex: 1, minWidth: 0 },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  digits: { fontVariant: ['tabular-nums'] },
  arrow: { width: 8, height: 8, borderTopWidth: 2, borderRightWidth: 2, borderRadius: 1 },
  adjust: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  face: { minHeight: 54, alignItems: 'center', justifyContent: 'center' },
  hour: { fontSize: 26, letterSpacing: -1, fontWeight: '600' },
  period: { minWidth: 48, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
})
