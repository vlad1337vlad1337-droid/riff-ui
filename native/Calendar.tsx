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
// https://riffui.com/components/calendar/

import * as React from 'react'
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

// Opt in only after checking the platform preference. Safe for server rendering.
function useMotionAllowed() {
  const [allowed, setAllowed] = React.useState(false)
  React.useEffect(() => {
    if (Platform.OS === 'web') {
      type Media = {
        matches: boolean
        addEventListener(event: 'change', handler: () => void): void
        removeEventListener(event: 'change', handler: () => void): void
      }
      const browser = globalThis as { matchMedia?: (query: string) => Media }
      const media = browser.matchMedia?.('(prefers-reduced-motion: reduce)')
      if (!media) return
      const update = () => setAllowed(!media.matches)
      update()
      media.addEventListener('change', update)
      return () => media.removeEventListener('change', update)
    }
    let live = true
    const update = (reduced: boolean) => { if (live) setAllowed(!reduced) }
    AccessibilityInfo.isReduceMotionEnabled().then(update, () => update(true))
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', update)
    return () => { live = false; sub.remove() }
  }, [])
  return allowed
}

function useReveal(key: string | number | boolean, allowed: boolean) {
  const [progress] = React.useState(() => new Animated.Value(1))
  const previous = React.useRef(key)
  React.useEffect(() => {
    const changed = previous.current !== key
    previous.current = key
    if (!allowed || !changed) {
      progress.setValue(1)
      return
    }
    progress.setValue(0)
    const animation = Animated.timing(progress, {
      toValue: 1, duration: 230, easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    })
    animation.start()
    return () => animation.stop()
  }, [key, allowed, progress])
  return progress
}

// Preserve the hue of thin indicators when the accent approaches the surface.
function indicatorColor(hex: string, darkSurface: boolean) {
  if (!/^#[a-f\d]{6}$/i.test(hex)) return hex
  const channels = [1, 3, 5].map(i => {
    const n = parseInt(hex.slice(i, i + 2), 16) / 255
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
  })
  const level = channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
  const target = darkSurface ? Math.max(level, 0.26) : Math.min(level, 0.21)
  if (target === level) return hex
  const end = darkSurface ? 1 : 0
  return '#' + channels.map(n => {
    const linear = n + (end - n) * (target - level) / (end - level)
    const srgb = linear <= 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055
    return Math.round(255 * srgb).toString(16).padStart(2, '0')
  }).join('')
}

export type CalendarProps = Theme & {
  value: Date
  onChange: (day: Date) => void
  markedDates?: readonly Date[]
}

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
const weekdays = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

// Local noon keeps the selected calendar day independent of UTC conversion.
function monthStart(year: number, month: number) {
  return new Date(year, month, 1, 12)
}

export function Calendar({
  value, onChange, markedDates = [], accent = '#ff5425', dark = false, radius = 14,
}: CalendarProps) {
  const selectedYear = value.getFullYear()
  const selectedMonth = value.getMonth()
  const [cursor, setCursor] = React.useState(() => monthStart(selectedYear, selectedMonth))
  React.useEffect(() => {
    setCursor(monthStart(selectedYear, selectedMonth))
  }, [selectedYear, selectedMonth])

  const allowed = useMotionAllowed()
  const page = useReveal(cursor.getTime(), allowed)
  const selection = useReveal(value.getTime(), allowed)
  const direction = React.useRef(1)
  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const offset = (cursor.getDay() + 6) % 7
  const days = new Date(year, month + 1, 0).getDate()
  const ink = dark ? '#fafafa' : '#171717'
  const signal = indicatorColor(accent, dark)
  const muted = dark ? '#bcbcbc' : '#696969'
  const surface = dark ? '#1e1e21' : '#fff'

  return (
    <View style={[styles.card, {
      backgroundColor: surface, borderColor: dark ? '#393939' : '#e8e8e8', borderRadius: radius,
    }]}>
      <View style={styles.header}>
        <Text role={Platform.OS === "web" ? undefined : "heading"} accessibilityLiveRegion="polite" numberOfLines={1} adjustsFontSizeToFit style={[styles.title, { color: ink }]}>
          {months[month]} <Text style={{ color: muted, fontWeight: '400' }}>{year}</Text>
        </Text>
        {[-1, 1].map(delta => (
          <Pressable
            key={delta}
            role="button"
            accessibilityLabel={delta < 0 ? 'Previous month' : 'Next month'}
            onPress={() => {
              direction.current = delta
              setCursor(monthStart(year, month + delta))
            }}
            style={({ pressed, hovered }: TouchState) => [styles.arrowButton, { outlineColor: ink, borderRadius: radius, backgroundColor: pressed || hovered ? ink + '0d' : 'transparent' }]}
          >
            <View style={[styles.arrow, {
              borderColor: ink, transform: [{ rotate: delta < 0 ? '-135deg' : '45deg' }],
            }]} />
          </Pressable>
        ))}
      </View>
      <View style={styles.row}>
        {weekdays.map(label => (
          <Text key={label} style={[styles.label, { color: muted }]}>{label}</Text>
        ))}
      </View>
      <Animated.View role="radiogroup" accessibilityLabel="Day" style={{
        opacity: page.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }),
        transform: [{ translateX: page.interpolate({ inputRange: [0, 1], outputRange: [12 * direction.current, 0] }) }],
      }}>
        {Array.from({ length: 6 }, (_, row) => (
          <View key={row} style={styles.row}>
            {weekdays.map((weekday, column) => {
              const day = row * 7 + column - offset + 1
              const adjacent = day < 1 || day > days
              const date = new Date(year, month, day, 12)
              const selected = sameDay(date, value)
              const marked = markedDates.some(d => sameDay(d, date))
              return (
                <Pressable
                  key={weekday}
                  role="radio" {...spaceKey}
                  accessibilityLabel={months[date.getMonth()] + ' ' + date.getDate() + ', ' + date.getFullYear() + (marked ? ', event' : '')}
                  aria-checked={selected}
                  onPress={() => {
                    if (adjacent) { direction.current = day < 1 ? -1 : 1; setCursor(monthStart(year,month + direction.current)) }
                    else if (selectedMonth !== month || selectedYear !== year) direction.current = 1
                    onChange(date)
                  }}
                  style={({ pressed, hovered }: TouchState) => [styles.cell, {
                    borderRadius: Math.min(radius * 1.3, 18), outlineColor: ink, outlineOffset: -2,
                    backgroundColor: pressed || hovered ? ink + '0d' : 'transparent',
                  }]}
                >
                  <View style={[styles.day, { borderRadius: Math.min(radius * 1.3, 18) }]}>
                    {selected && (
                      <Animated.View style={[StyleSheet.absoluteFill, {
                        borderRadius: Math.min(radius * 1.3, 18),
                        transform: [{ scale: selection.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }],
                        backgroundColor: accent, opacity: dark ? 0.3 : 0.18,
                      }]} />
                    )}
                    <Text style={{ color: adjacent ? muted : ink, fontWeight: selected ? '800' : adjacent ? '400' : '500', fontSize: 13 }}>{date.getDate()}</Text>
                    {(marked || selected) && (
                      <View style={[styles.dot, { backgroundColor: signal, width: selected ? 10 : 4 }]} />
                    )}
                  </View>
                </Pressable>
              )
            })}
          </View>
        ))}
      </Animated.View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [date, setDate] = React.useState(() => new Date(2026, 5, 16, 12))
  return (
    <Calendar
      {...theme}
      value={date}
      onChange={setDate}
      markedDates={[new Date(2026, 5, 8), new Date(2026, 5, 24)]}
    />
  )
}

const styles = StyleSheet.create({
  card: { width: '100%', maxWidth: 312, alignSelf: 'center', padding: 10, borderWidth: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: 4 },
  title: { flex: 1, fontSize: 14, fontWeight: '600', letterSpacing: -0.5 },
  arrowButton: { width: 36, height: 40, alignItems: 'center', justifyContent: 'center' },
  arrow: { width: 9, height: 9, borderTopWidth: 2, borderRightWidth: 2 },
  row: { flexDirection: 'row' },
  label: { flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '500', paddingVertical: 6 },
  cell: { flex: 1, minHeight: 35, alignItems: 'center', justifyContent: 'center' },
  day: { width: '100%', maxWidth: 36, minHeight: 33, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  dot: { position: 'absolute', height: 4, bottom: 3, borderRadius: 2 },
})
