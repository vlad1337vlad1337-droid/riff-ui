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
// https://riffui.com/components/timeline/

import { useEffect, useState } from 'react'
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

function useTween(value: number, duration = 220) {
  const reduced = useReducedMotion()
  const [mix] = useState(() => new Animated.Value(value))
  useEffect(() => {
    if (reduced) {
      mix.setValue(value)
      return
    }
    const animation = Animated.timing(mix, {
      toValue: value, duration, easing: Easing.out(Easing.cubic), useNativeDriver: false,
    })
    animation.start()
    return () => animation.stop()
  }, [value, duration, mix, reduced])
  return mix
}

function card(c: ReturnType<typeof palette>): ViewStyle {
  return {
    width: '100%', maxWidth: 312, alignSelf: 'center', backgroundColor: c.surface,
    borderRadius: c.radius, borderColor: c.line, borderWidth: 1, padding: 16, gap: 14,
  }
}

export type TimelineItem = { title: string; time: string; detail: string }

export type TimelineProps = Theme & {
  events: readonly TimelineItem[]
  selected: number
  onSelect: (index: number) => void
}

function EventRow({ entry, active, last, toggle, c }: {
  entry: TimelineItem; active: boolean; last: boolean; toggle: () => void; c: ReturnType<typeof palette>
}) {
  const open = useTween(active ? 1 : 0)
  const [height, setHeight] = useState(44)
  return (
    <Pressable role="button" aria-expanded={active} accessibilityState={{ expanded: active }} onPress={toggle}
      style={({ pressed }) => ({ flexDirection: 'row', gap: 10, opacity: pressed ? 0.8 : 1 })}>
      <View aria-hidden style={{ width: 16, alignItems: 'center' }}>
        {!last && <View style={{ position: 'absolute', top: 26, bottom: -16, width: 2, backgroundColor: c.line }} />}
        <View style={{
          width: 14, height: 14, marginTop: 16, borderRadius: 7, borderWidth: 2,
          backgroundColor: active ? c.accent : c.surface, borderColor: active ? c.accent : c.muted,
          alignItems: 'center', justifyContent: 'center',
        }}>
          {active && <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: inkOn(c.accent) }} />}
        </View>
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', minHeight: 46, gap: 6, alignItems: 'center' }}>
          <Text style={{ color: c.ink, fontWeight: active ? '700' : '500', flex: 1, fontSize: 14 }}>{entry.title}</Text>
          <Text style={{ color: c.muted, fontSize: 12, fontVariant: ['tabular-nums'] }}>{entry.time}</Text>
        </View>
        <Animated.View aria-hidden={!active} style={{
          opacity: open, height: open.interpolate({ inputRange: [0, 1], outputRange: [0, height] }), overflow: 'hidden',
        }}>
          <View onLayout={e => setHeight(e.nativeEvent.layout.height)}
            style={{ position: 'absolute', left: 0, right: 0, top: 0, paddingBottom: 8 }}>
            <Text style={{ fontSize: 13, color: c.muted, lineHeight: 18 }}>{entry.detail}</Text>
          </View>
        </Animated.View>
      </View>
    </Pressable>
  )
}

export function Timeline({ events, selected, onSelect, ...theme }: TimelineProps) {
  const c = palette(theme)
  return (
    <View style={[card(c), { gap: 0, paddingVertical: 9 }]}>
      {events.map((entry, i) => (
        <EventRow key={i} active={i === selected} c={c} entry={entry} last={i === events.length - 1}
          toggle={() => onSelect(i === selected ? -1 : i)} />
      ))}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [selected, set] = useState(1)
  return <Timeline {...theme} selected={selected} onSelect={set}
    events={[
      { title: 'Coffee', time: '09:00', detail: 'Start in the hotel courtyard.' },
      { title: 'Gallery tour', time: '10:30', detail: 'Meet the guide inside the west entrance.' },
      { title: 'Lunch', time: '12:45', detail: 'Table for three on the roof terrace.' },
    ]}
  />
}
