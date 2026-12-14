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
// https://riffui.com/components/wheel-date-time-picker/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Platform, Pressable, ScrollView, StyleSheet, Text, View, type PointerEvent } from 'react-native'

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

const rowHeight = 44

type WheelProps = {
  color: ReturnType<typeof palette>
  label: string
  options: readonly string[]
  index: number
  choose: (index: number) => void
  grow?: number
}

function Wheel({ color: c, label, options, index, choose, grow = 1 }: WheelProps) {
  const reduced = useReducedMotion()
  const ref = useRef<ScrollView>(null)
  const [ready, mount] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const first = useRef(true)
  const mouse = useRef({ down: false, y: 0, offset: 0, moved: false })
  const offset = useRef(0)
  const latest = useRef({ choose, index })
  const buttons = useRef<(View | null)[]>([])
  useEffect(() => { latest.current = { choose, index } }, [choose, index])
  useEffect(() => {
    mount(true)
    return () => { if (timer.current) clearTimeout(timer.current) }
  }, [])

  function align(i: number, animate: boolean) {
    ref.current?.scrollTo({ y: rowHeight * i, animated: animate && !reduced })
  }
  useEffect(() => {
    if (!ready) return
    if (timer.current) clearTimeout(timer.current)
    align(index, !first.current)
    first.current = false
  }, [ready, index, options.length, reduced])

  // Debounce scroll events so dragging across a long series only commits once.
  function settle() {
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      if (mouse.current.down || !options.length) return
      const next = Math.min(options.length - 1, Math.max(0, Math.round(offset.current / rowHeight)))
      if (latest.current.index !== next) latest.current.choose(next)
      else if (Math.abs(offset.current - next * rowHeight) > 0.5) align(next, true)
    }, 130)
  }

  // Native platforms already provide touch scrolling. Support dragging with a web mouse too.
  const drag = Platform.OS === 'web' ? {
    onPointerDown(e: PointerEvent) {
      const p = e.nativeEvent
      mouse.current = { down: p.pointerType === 'mouse' && p.button === 0, y: p.clientY, offset: offset.current, moved: false }
    },
    onPointerMove(e: PointerEvent) {
      const state = mouse.current
      const dy = state.y - e.nativeEvent.clientY
      if (!state.down || Math.abs(dy) < 4) return
      state.moved = true
      const host = e.currentTarget as unknown as { setPointerCapture?: (id: number) => void }
      host.setPointerCapture?.(e.nativeEvent.pointerId)
      offset.current = Math.min((options.length - 1) * rowHeight, Math.max(0, state.offset + dy))
      ref.current?.scrollTo({ y: offset.current, animated: false })
    },
    onPointerUp() {
      const state = mouse.current
      state.down = false
      if (state.moved) settle()
    },
    onPointerCancel() { mouse.current.down = false; settle() },
    onKeyDown(e: { key: string; preventDefault: () => void }) {
      const delta = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
      if (!delta) return
      e.preventDefault()
      const next = Math.min(options.length - 1, Math.max(0, index + delta))
      if (options[next] !== undefined) {
        buttons.current[next]?.focus()
        choose(next)
      }
    },
  } : {}

  return (
    <View {...drag} style={[s.wheel, { flex: grow }]}>
      <Text style={[s.tiny, { color: c.muted, textAlign: 'center' }]}>{label}</Text>
      <View role="radiogroup" accessibilityLabel={label} style={{ height: rowHeight * 3 }}>
        <View aria-hidden style={[s.band, { backgroundColor: c.accent, borderRadius: c.radius }]} />
        <View aria-hidden style={[s.notch, { backgroundColor: c.accent }]} />
        {ready ? (
          <ScrollView
            ref={ref}
            snapToInterval={rowHeight}
            decelerationRate="fast"
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled
            keyboardShouldPersistTaps="always"
            contentContainerStyle={{ paddingVertical: rowHeight }}
            onContentSizeChange={() => align(index, false)}
            scrollEventThrottle={16}
            onScroll={e => { offset.current = e.nativeEvent.contentOffset.y; settle() }}
          >
            {options.map((option, i) => (
              <Pressable
                key={i} role="radio" {...spaceKey} aria-checked={i === index}
                ref={node => { buttons.current[i] = node }}
                tabIndex={i === index ? 0 : -1}
                onPress={() => { if (i !== index) choose(i); else align(i, true) }}
                style={({ pressed, hovered }: TouchState) => [s.wheelRow, {
                  borderRadius: c.radius, outlineOffset: -2, outlineColor: c.text,
                  backgroundColor: i !== index && (pressed || hovered) ? c.soft : 'transparent',
                }]}
              >
                <Text numberOfLines={1} adjustsFontSizeToFit style={[s.wheelText, {
                  fontWeight: i === index ? '700' : '500', color: i === index ? c.text : c.muted,
                }]}>{option}</Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : [-1, 0, 1].map(delta => (
          <View key={delta} style={s.wheelRow}>
            <Text style={[s.wheelText, {
              fontWeight: delta === 0 ? '700' : '500', color: delta === 0 ? c.text : c.muted,
            }]}>{options[index + delta] ?? ''}</Text>
          </View>
        ))}
      </View>
    </View>
  )
}

function two(value: number) {
  return String(value).padStart(2, '0')
}

const minutes = Array.from({ length: 60 }, (_, i) => two(i))

function replaceTime(date: Date, hour: number, minute: number) {
  const copy = new Date(date.getTime())
  copy.setHours(hour, minute, 0, 0)
  return copy
}

function dayStamp(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12).getTime()
}

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']


const hours = Array.from({ length: 24 }, (_, i) => two(i))

export type WheelDateTimePickerProps = Theme & {
  days: readonly Date[]
  value: Date
  onChange: (value: Date) => void
}

export function WheelDateTimePicker({ value, onChange, days, ...theme }: WheelDateTimePickerProps) {
  const c = palette(theme)
  const hour = value.getHours()
  const minute = value.getMinutes()
  const index = days.findIndex(day => dayStamp(day) === dayStamp(value))
  if (index < 0) return <Text role="alert" style={{ color: c.danger }}>Choose an available date.</Text>
  return (
    <View style={[s.card, s.row, {
      backgroundColor: c.surface, borderRadius: c.radius + 6, borderColor: c.line, padding: 8, gap: 4,
    }]}>
      <Wheel
        label="Date" color={c} grow={1.5}
        index={index} options={days.map(day => months[day.getMonth()] + ' ' + day.getDate())}
        choose={i => onChange(replaceTime(days[i]!, hour, minute))}
      />
      <Wheel
        label="Hour" color={c}
        index={hour} options={hours}
        choose={i => onChange(replaceTime(value, i, minute))}
      />
      <Wheel
        label="Minute" color={c}
        index={minute} options={minutes}
        choose={i => onChange(replaceTime(value, hour, i))}
      />
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [start, choose] = useState(() => new Date(2026, 5, 18, 14, 30))
  const days = Array.from({ length: 14 }, (_, i) => new Date(2026, 5, 14 + i, 12))
  return <WheelDateTimePicker {...theme} days={days} value={start} onChange={choose} />
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 312, borderWidth: 1, padding: 12, gap: 10, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  tiny: { fontSize: 12, fontWeight: '500', letterSpacing: -0.15, flexShrink: 1 },
  wheel: { minWidth: 0, gap: 5 },
  wheelRow: { height: rowHeight, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 5 },
  wheelText: { userSelect: 'none', fontSize: 16, letterSpacing: -0.3, fontVariant: ['tabular-nums'] },
  band: { position: 'absolute', top: rowHeight + 1, left: 0, right: 0, height: rowHeight - 2, opacity: 0.15 },
  notch: { position: 'absolute', top: rowHeight * 1.5 - 7, height: 14, left: 0, width: 3, borderRadius: 2 },
})
