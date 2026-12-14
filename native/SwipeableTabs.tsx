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
// https://riffui.com/components/swipeable-tabs/

import * as React from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View, type GestureResponderEvent, type PointerEvent, type ViewStyle } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

function colors({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent, radius, dark,
    ink: dark ? '#fafafa' : '#171717',
    muted: dark ? '#bcbcbc' : '#636367',
    surface: dark ? '#202020' : '#fff',
    soft: dark ? '#363639' : '#f1f1f3',
    line: dark ? '#424245' : '#e5e5e7',
  }
}

function inkOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? '#000' : '#fff'
}

function useReducedMotion() {
  const [reduced, setReduced] = React.useState(true)
  React.useEffect(() => {
    if (Platform.OS === 'web') {
      type Media = {
        matches: boolean
        addEventListener?: (name: string, fn: () => void) => void
        removeEventListener?: (name: string, fn: () => void) => void
      }
      const media = (globalThis as { matchMedia?: (query: string) => Media })
        .matchMedia?.('(prefers-reduced-motion: reduce)')
      if (!media) return
      const update = () => setReduced(media.matches)
      update()
      media.addEventListener?.('change', update)
      return () => media.removeEventListener?.('change', update)
    }
    let live = true
    const update = (value: boolean) => { if (live) setReduced(value) }
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', update)
    AccessibilityInfo.isReduceMotionEnabled().then(update, () => update(true))
    return () => { live = false; sub.remove() }
  }, [])
  return reduced
}

function useTween(value: number, duration = 180, layout = false) {
  const reduced = useReducedMotion()
  const [mix] = React.useState(() => new Animated.Value(value))
  React.useEffect(() => {
    if (reduced) {
      mix.setValue(value)
      return
    }
    const transition = Animated.timing(mix, {
      toValue: value, duration, easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web' && !layout,
    })
    transition.start()
    return () => transition.stop()
  }, [value, mix, duration, reduced, layout])
  return mix
}

export type SwipeableTabsProps = Theme & {
  label: string
  items: readonly { label: string; content: React.ReactNode }[]
  value: number
  onChange: (index: number) => void
}

const web = Platform.OS === 'web'
const touchStyle = web ? { touchAction: 'pan-y', userSelect: 'none' } as ViewStyle : undefined

function useSwipe(value: number, count: number, onChange: (index: number) => void) {
  const reduced = useReducedMotion()
  const [offset] = React.useState(() => new Animated.Value(0))
  const width = React.useRef(0)
  const previous = React.useRef(value)
  const release = React.useRef(0)
  const [neighbor, preview] = React.useState<number | null>(null)
  const drag = React.useRef({ x: 0, y: 0, active: false, moved: false })
  React.useEffect(() => () => offset.stopAnimation(), [offset])
  function settle() {
    if (reduced) { offset.setValue(0); preview(null); return }
    Animated.timing(offset, {
      toValue: 0, duration: 230, easing: Easing.out(Easing.cubic), useNativeDriver: !web,
    }).start(({ finished }) => { if (finished) preview(null) })
  }
  React.useLayoutEffect(() => {
    const from = previous.current
    previous.current = value
    if (from === value) return
    const direction = value > from ? 1 : -1
    offset.setValue(reduced ? 0 : width.current * direction + release.current)
    release.current = 0
    preview(from)
    settle()
  }, [value])
  function begin(x: number, y: number) {
    drag.current = { x, y, active: true, moved: false }
  }
  function claim(x: number, y: number) {
    const d = drag.current
    if (!d.active) return false
    const dx = Math.abs(x - d.x)
    if (Math.abs(y - d.y) > Math.max(6, dx)) d.active = false
    return d.active && dx > 6
  }
  function move(x: number) {
    const d = drag.current
    if (!d.active) return
    d.moved = true
    const dx = x - d.x
    const edge = (dx > 0 && value === 0) || (dx < 0 && value === count - 1)
    if (reduced) return
    preview(edge ? null : value + (dx > 0 ? -1 : 1))
    offset.setValue(edge ? Math.max(-18, Math.min(18, dx * 0.14))
      : Math.max(-width.current, Math.min(width.current, dx)))
  }
  function finish(x: number, cancel = false) {
    const d = drag.current
    if (!d.active) return
    d.active = false
    if (!d.moved) return
    const dx = x - d.x
    const next = value + (dx > 0 ? -1 : 1)
    if (!cancel && next >= 0 && next < count && Math.abs(dx) >= Math.max(32, width.current * 0.2)) {
      release.current = Math.max(-width.current, Math.min(width.current, dx))
      onChange(next)
    }
    settle()
  }
  const handlers = web ? {
    onPointerDown(event: PointerEvent) {
      const e = event.nativeEvent
      if (!e.isPrimary || e.button !== 0) return
      const target = event.target as unknown as { setPointerCapture?(id: number): void }
      target.setPointerCapture?.(e.pointerId)
      begin(e.clientX, e.clientY)
    },
    onPointerMove(event: PointerEvent) {
      const e = event.nativeEvent
      if (!e.isPrimary || !drag.current.active) return
      if (!drag.current.moved) {
        if (!claim(e.clientX, e.clientY)) return
        const pane = event.currentTarget as unknown as { setPointerCapture?(id: number): void }
        pane.setPointerCapture?.(e.pointerId)
      }
      move(e.clientX)
    },
    onPointerUp({ nativeEvent: e }: PointerEvent) { if (e.isPrimary) finish(e.clientX) },
    onPointerCancel() { finish(0, true) },
  } : {
    onStartShouldSetResponderCapture({ nativeEvent: e }: GestureResponderEvent) {
      begin(e.pageX, e.pageY)
      return false
    },
    onMoveShouldSetResponderCapture({ nativeEvent: e }: GestureResponderEvent) { return claim(e.pageX, e.pageY) },
    onResponderGrant({ nativeEvent: e }: GestureResponderEvent) { move(e.pageX) },
    onResponderMove({ nativeEvent: e }: GestureResponderEvent) { move(e.pageX) },
    onResponderRelease({ nativeEvent: e }: GestureResponderEvent) { finish(e.pageX) },
    onResponderTerminate() { finish(0, true) },
  }
  return { handlers, width, offset, neighbor }
}

export function SwipeableTabs({ label, items, value, onChange, ...theme }: SwipeableTabsProps) {
  const c = colors(theme)
  const refs = React.useRef<(View | null)[]>([])
  const index = Math.max(0, Math.min(value, items.length - 1))
  const itemWidth = 100 / Math.max(1, items.length)
  const mix = useTween(index, 205, true)
  const { handlers, width, offset, neighbor } = useSwipe(index, items.length, onChange)
  if (!items.length) return null

  function keyboard(i: number) {
    if (Platform.OS !== 'web') return {}
    return {
      onKeyDown(e: { key: string; preventDefault(): void }) {
        const keys: Record<string, number> = {
          ArrowRight: (i + 1) % items.length, ArrowLeft: (i + items.length - 1) % items.length,
          Home: 0, End: items.length - 1,
        }
        const target = keys[e.key]
        if (typeof target !== 'number') return
        e.preventDefault()
        refs.current[target]?.focus()
        onChange(target)
      },
    }
  }

  return (
    <View style={[styles.card, {
      backgroundColor: c.surface, borderRadius: c.radius, borderColor: c.line,
    }]}>
      <View role="tablist" accessibilityLabel={label} style={[styles.bar, { borderColor: c.line }]}>
        {items.map((item, i) => (
          <Pressable
            key={item.label} {...keyboard(i)}
            ref={node => { refs.current[i] = node }}
            role="tab" accessibilityLabel={item.label} aria-selected={i === index}
            tabIndex={i === index ? 0 : -1}
            onPress={() => onChange(i)}
            style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.tab, {
              opacity: pressed ? 0.78 : 1, backgroundColor: hovered ? c.soft : 'transparent',
              borderRadius: c.radius * 0.65, outlineColor: c.ink, outlineOffset: -4,
            }]}
          >
            <Text style={{ color: i === index ? c.ink : c.muted, fontSize: 13, fontWeight: i === index ? '700' : '500' }}>
              {item.label}
            </Text>
          </Pressable>
        ))}
        <Animated.View style={[styles.indicator, {
          width: `${itemWidth}%`,
          left: mix.interpolate({ inputRange: [0, 1], outputRange: ['0%', `${itemWidth}%`] }),
        }]}>
          <View style={[styles.line, { backgroundColor: c.accent }]} />
        </Animated.View>
      </View>
      <View
        {...handlers} onLayout={e => { width.current = e.nativeEvent.layout.width }}
        role="tabpanel" accessibilityLabel={items[index]!.label} tabIndex={0}
        style={[touchStyle, { overflow: 'hidden', outlineOffset: -3, outlineColor: c.ink }]}
      >
        <Animated.View style={{ transform: [{ translateX: offset }] }}>
          {items[index]!.content}
          {neighbor !== null && neighbor !== index && items[neighbor] && (
            <View aria-hidden importantForAccessibility="no-hide-descendants"
              style={{ position: 'absolute', top: 0, width: '100%', pointerEvents: 'none',
                left: neighbor > index ? '100%' : '-100%' }}>
              {items[neighbor]!.content}
            </View>
          )}
        </Animated.View>
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [value, select] = React.useState(1)
  const items = ['Tokyo', 'Paris', 'Lima'].map((label, index) => {
    const fill = [c.ink, c.accent, c.muted][index]!
    const ink = inkOn(fill)
    return {
      label,
      content: (
        <View style={{ backgroundColor: fill, minHeight: 138, padding: 18, overflow: 'hidden' }}>
          {Array.from({ length: 14 }, (_, i) => (
            <View key={i} style={{
              position: 'absolute', borderRadius: 94, borderWidth: 1, borderColor: ink, opacity: 0.29,
              width: 184 - i * 10, height: 184 - i * 10, right: -72 + i * 5, top: -24 + i * 5,
            }} />
          ))}
          <Text style={{ color: ink, fontWeight: '600', letterSpacing: 1.6, fontSize: 12 }}>CITY GUIDE</Text>
          <Text style={{ color: ink, fontSize: 28, letterSpacing: -1, fontWeight: '700', marginVertical: 9 }}>{label}</Text>
          <Text style={{ color: ink, fontSize: 13 }}>{['Shibuya', 'Montmartre', 'Barranco'][index]}</Text>
        </View>
      ),
    }
  })
  return <SwipeableTabs {...theme} label="City guides" items={items} value={value} onChange={select} />
}

const styles = StyleSheet.create({
  card: { width: '100%', maxWidth: 306, borderWidth: 1, overflow: 'hidden' },
  bar: { flexDirection: 'row', borderBottomWidth: 1 },
  tab: { flex: 1, minHeight: 49, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 3 },
  indicator: { position: 'absolute', bottom: 0, alignItems: 'center', pointerEvents: 'none' },
  line: { height: 3, width: '64%', borderRadius: 2 },
})
