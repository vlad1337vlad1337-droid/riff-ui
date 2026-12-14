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
// https://riffui.com/components/date-time-picker/

import { useLayoutEffect, type ReactNode, useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Modal, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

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

function clock(date: Date) {
  return (date.getHours() % 12 || 12) + ':' + two(date.getMinutes()) + (date.getHours() < 12 ? ' AM' : ' PM')
}

export type DateTimePickerProps = Theme & {
  label: string
  value: Date
  onChange: (value: Date) => void
}

// Keep the file usable in mobile TypeScript projects without the DOM library.
type WebEvent = { key: string; target: unknown; preventDefault(): void; stopPropagation(): void }
type Watchable = {
  addEventListener(name: string, handler: (event: WebEvent) => void, capture?: boolean): void
  removeEventListener(name: string, handler: (event: WebEvent) => void, capture?: boolean): void
}
type Host = {
  ownerDocument: Watchable & {
    activeElement: unknown
    defaultView: Watchable & {
      innerHeight: number
      innerWidth: number
      visualViewport?: Watchable & {height: number; offsetTop: number}
      ResizeObserver?: new (fn: () => void) => {observe(node: Host): void; disconnect(): void}
    }
  }
  style: Record<string, string>
  offsetHeight: number
  setAttribute(name: string, value: string): void
  showPopover?(): void
  hidePopover?(): void
  matches(selector: string): boolean
  contains(node: unknown): boolean
  focus(): void
  querySelector(selector: string): Host | null
  querySelectorAll(selector: string): ArrayLike<Host>
  getBoundingClientRect(): {width: number; left: number; top: number; bottom: number}
}

// The browser top layer escapes clipped parents without a React DOM dependency.
// Phone pickers use a native modal; editable suggestions keep their keyboard.
function FloatingPanel({ anchor, dismiss, radius, children, editable = false }: {
  anchor: { current: View | null }
  dismiss: () => void
  radius: number
  children: ReactNode
  editable?: boolean
}) {
  const panel = useRef<View>(null)
  const close = useRef(dismiss)
  close.current = dismiss
  useLayoutEffect(() => {
    if (Platform.OS !== 'web') return
    const box = panel.current as unknown as Host
    const host = anchor.current as unknown as Host
    if (!box || !host) return
    const doc = host.ownerDocument
    const win = doc.defaultView
    if (!win) return
    // Position using the button and actual panel dimensions, flipping above if needed.
    Object.assign(box.style, {
      position: 'fixed', inset: 'auto', margin: '0', padding: '0', border: 'none',
      background: 'transparent', boxSizing: 'border-box', zIndex: '2147483000',
      overflow: 'auto', overscrollBehavior: 'contain', scrollbarWidth: 'none',
      boxShadow: '0 12px 32px rgb(0 0 0 / 16%), 0 2px 6px rgb(0 0 0 / 6%)',
    })
    if (typeof box.showPopover === 'function') {
      box.setAttribute('popover', 'manual')
      box.showPopover()
    }
    function position() {
      if (!win) return
      const rect = host.getBoundingClientRect()
      const view = win.visualViewport
      const top = view?.offsetTop ?? 0
      const bottom = top + (view?.height ?? win.innerHeight)
      const width = Math.min(rect.width, win.innerWidth - 24)
      const below = bottom - rect.bottom - 20
      const above = rect.top - top - 20
      const room = Math.max(100, above, below)
      box.style.width = width + 'px'
      box.style.maxHeight = room + 'px'
      const height = box.offsetHeight
      const y = below >= height || below >= above ? rect.bottom + 7 : rect.top - height - 7
      box.style.top = Math.max(top + 10, Math.min(bottom - height - 10, y)) + 'px'
      box.style.left = Math.max(12, Math.min(win.innerWidth - width - 12, rect.left)) + 'px'
    }
    position()
    function outside(e: WebEvent) {
      if (!host.contains(e.target) && !box.contains(e.target)) close.current()
    }
    function keyboard(e: WebEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        close.current()
        if (!editable) host.querySelector('[aria-expanded="true"]')?.focus()
        return
      }
      if (editable || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return
      const items = Array.from(box.querySelectorAll('[role="button"]:not([aria-disabled="true"]), [role="radio"]'))
      if (!items.length) return
      e.preventDefault()
      const index = items.findIndex(item => item === doc.activeElement)
      const delta = e.key === 'ArrowDown' ? 1 : -1
      items[index < 0 ? delta > 0 ? 0 : items.length - 1 : (index + delta + items.length) % items.length]?.focus()
    }
    const observer = win.ResizeObserver ? new win.ResizeObserver(position) : undefined
    observer?.observe(host)
    observer?.observe(box)
    doc.addEventListener('pointerdown', outside, true)
    doc.addEventListener('focusin', outside, true)
    doc.addEventListener('keydown', keyboard, true)
    win.addEventListener('scroll', position, true)
    win.addEventListener('resize', position)
    win.visualViewport?.addEventListener('resize', position)
    return () => {
      observer?.disconnect()
      doc.removeEventListener('pointerdown', outside, true)
      doc.removeEventListener('focusin', outside, true)
      doc.removeEventListener('keydown', keyboard, true)
      win.removeEventListener('scroll', position, true)
      win.removeEventListener('resize', position)
      win.visualViewport?.removeEventListener('resize', position)
      if (typeof box.hidePopover === 'function' && box.matches(':popover-open')) box.hidePopover()
    }
  }, [anchor, editable])
  if (Platform.OS === 'web') return (
    <View ref={panel} style={{ position: 'absolute', borderRadius: radius }}>{children}</View>
  )
  if (editable) return (
    <View style={{position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 6, zIndex: 50, elevation: 8}}>
      {children}
    </View>
  )
  return (
    <Modal visible transparent onRequestClose={dismiss} animationType="none">
      <View style={{ flex: 1, padding: 18, alignItems: 'center', justifyContent: 'center' }}>
        <Pressable role="button" accessibilityLabel="Close" onPress={dismiss}
          style={[StyleSheet.absoluteFillObject, { backgroundColor: '#0005' }]} />
        <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 312 }}>{children}</View>
      </View>
    </Modal>
  )
}

export function DateTimePicker({ label, value, onChange, ...theme }: DateTimePickerProps) {
  const anchor = useRef<View>(null)
  const c = palette(theme)
  const [panel, show] = useState<'date' | 'time' | null>(null)
  const reveal = useReveal(panel ?? '')
  function pickDay(day: Date) {
    const next = new Date(day.getTime())
    next.setHours(value.getHours(), value.getMinutes(), 0, 0)
    onChange(next)
    show(null)
  }
  return (
    <View ref={anchor} style={s.root}>
      <Text style={[s.label, { color: c.text }]}>{label}</Text>
      <View style={[s.row, { gap: 6 }]}>
        {(['date', 'time'] as const).map(key => {
          const active = panel === key
          const text = key === 'date' ? dateLabel(value) : clock(value)
          return (
            <Pressable
              key={key} role="button" aria-expanded={active}
              accessibilityLabel={'Edit ' + key + ', ' + text}
              onPress={() => show(active ? null : key)}
              style={({ pressed, hovered }: TouchState) => [s.center, {
                flex: key === 'date' ? 1.42 : 1, borderWidth: 1, borderColor: active ? c.focus : c.input,
                borderRadius: c.radius, backgroundColor: pressed || hovered ? c.soft : c.surface, minHeight: 52, padding: 5,
              }]}
            >
              <Text style={[s.label, { color: c.text }]}>{text}</Text>
              {active && <View style={{ position: 'absolute', bottom: 5, width: 18, height: 3, borderRadius: 2, backgroundColor: c.accent }} />}
            </Pressable>
          )
        })}
      </View>
      {panel && (
        <FloatingPanel anchor={anchor} radius={c.radius} dismiss={() => show(null)}>
          <Animated.View style={reveal}>
            {panel === 'date'
              ? <Month color={c} anchor={value} start={value} onPick={pickDay} />
              : <View style={[s.card, { backgroundColor: c.surface, borderColor: c.line, borderRadius: c.radius }]}>
                  <Clock color={c} date={value} update={onChange} />
                </View>}
          </Animated.View>
        </FloatingPanel>
      )}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [start, choose] = useState(() => new Date(2026, 5, 18, 14, 30))
  return <DateTimePicker {...theme} label="Starts at" value={start} onChange={choose} />
}

const s = StyleSheet.create({
  root: { width: '100%', maxWidth: 286, gap: 8, alignSelf: 'center' },
  card: { width: '100%', maxWidth: 312, borderWidth: 1, padding: 12, gap: 10, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  center: { alignItems: 'center', justifyContent: 'center' },
  fill: { flex: 1, minWidth: 0 },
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
  adjust: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  face: { minHeight: 54, alignItems: 'center', justifyContent: 'center' },
  hour: { fontSize: 26, letterSpacing: -1, fontWeight: '600' },
  period: { minWidth: 48, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
})
