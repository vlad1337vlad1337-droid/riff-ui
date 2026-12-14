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
// https://riffui.com/components/tabs/

import * as React from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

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

export type TabsProps = Theme & {
  label: string
  items: readonly { label: string; content: React.ReactNode }[]
  value: number
  onChange: (index: number) => void
}

export function Tabs({ label, items, value, onChange, ...theme }: TabsProps) {
  const c = colors(theme)
  const refs = React.useRef<(View | null)[]>([])
  const index = Math.max(0, Math.min(value, items.length - 1))
  const itemWidth = 100 / Math.max(1, items.length)
  const mix = useTween(index, 205, true)
  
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
      <View role="tabpanel" accessibilityLabel={items[index]!.label} tabIndex={0} style={{ outlineOffset: -3, outlineColor: c.ink }}>
        {items[index]!.content}
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [value, select] = React.useState(0)
  const items = ['Now', 'Next', 'Later'].map((label, i) => ({
    label,
    content: (
      <View style={{ padding: 18, gap: 7 }}>
        <Text style={{ fontSize: 13, color: c.muted }}>{['09:30', '12:00', '17:15'][i]}</Text>
        <Text style={{ fontWeight: '600', fontSize: 19, letterSpacing: -0.5, color: c.ink }}>
          {['Design review', 'Team lunch', 'Studio session'][i]}
        </Text>
        <Text style={{ fontSize: 14, color: c.muted }}>{['Suite 12', 'Garden café', 'Room 9'][i]}</Text>
      </View>
    ),
  }))
  return <Tabs {...theme} label="Schedule" items={items} value={value} onChange={select} />
}

const styles = StyleSheet.create({
  card: { width: '100%', maxWidth: 306, borderWidth: 1, overflow: 'hidden' },
  bar: { flexDirection: 'row', borderBottomWidth: 1 },
  tab: { flex: 1, minHeight: 49, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 3 },
  indicator: { position: 'absolute', bottom: 0, alignItems: 'center', pointerEvents: 'none' },
  line: { height: 3, width: '64%', borderRadius: 2 },
})
