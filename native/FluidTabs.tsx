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
// https://riffui.com/components/fluid-tabs/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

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

function inkOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? '#000' : '#fff'
}

const routes = ['home', 'find', 'stats', 'you'] as const
const titles = ['Home', 'Find', 'Stats', 'You']
export type TabKey = (typeof routes)[number]

export type FluidTabsProps = Theme & {
  value: TabKey
  onChange: (tab: TabKey) => void
  labels?: Partial<Record<TabKey, string>>
  label?: string
}

// The four glyphs are drawn with native shapes so no icon font is required.
function Glyph({ name, color }: { name: TabKey; color: string }) {
  const stroke = { borderColor: color }
  const fill = { backgroundColor: color }
  return (
    <View aria-hidden style={styles.glyph}>
      {name === 'home' && <>
        <View style={[styles.roof, stroke]} />
        <View style={[styles.house, stroke]} />
        <View style={[styles.door, fill]} />
      </>}
      {name === 'find' && <>
        <View style={[styles.lens, stroke]} />
        <View style={[styles.handle, fill]} />
      </>}
      {name === 'stats' && (
        <View style={styles.pulse}>
          {[7, 14, 21, 12, 6].map(height =>
            <View key={height} style={[styles.bar, fill, { height }]} />
          )}
        </View>
      )}
      {name === 'you' && <>
        <View style={[styles.head, stroke]} />
        <View style={[styles.shoulders, stroke]} />
      </>}
    </View>
  )
}

export function FluidTabs({
  value, onChange, labels, label = 'Main navigation',
  accent = '#ff5425', dark = false, radius = 14,
}: FluidTabsProps) {
  const selected = routes.indexOf(value)
  const reduced = useReducedMotion()
  const [width, setWidth] = useState(0)
  const refs = useRef<Array<View | null>>([])
  const previous = useRef(selected)
  const [motion] = useState(() => ({
    left: new Animated.Value(selected),
    right: new Animated.Value(selected),
    weights: routes.map((_, i) => new Animated.Value(i === selected ? 1 : 0)),
  }))
  useEffect(() => {
    const from = previous.current
    previous.current = selected
    if (reduced || from === selected) {
      motion.left.setValue(selected)
      motion.right.setValue(selected)
      motion.weights.forEach((v, i) => v.setValue(i === selected ? 1 : 0))
      return
    }
    // Lead with the edge facing the destination. The trailing edge catches up.
    const spring = (v: Animated.Value, toValue: number, stiffness: number) =>
      Animated.spring(v, {
        toValue, stiffness, damping: 1.8 * Math.sqrt(stiffness), mass: 1,
        useNativeDriver: false,
      })
    const forward = selected > from
    const animation = Animated.parallel([
      spring(motion.left, selected, forward ? 270 : 490),
      spring(motion.right, selected, forward ? 490 : 270),
      ...motion.weights.map((v, i) => spring(v, i === selected ? 1 : 0, 360)),
    ])
    animation.start()
    return () => animation.stop()
  }, [selected, reduced, motion])

  const extra = Math.min(54, Math.max(28, width - 176))
  const step = (width - extra) / routes.length
  const compact = width < 226
  const x = Animated.multiply(motion.left, step)
  const stretch = Animated.multiply(Animated.subtract(motion.right, motion.left), step)
  const markerWidth = Animated.add(stretch, step + extra)
  const ink = inkOn(accent)
  const inactive = dark ? '#d1d1d6' : '#505056'
  const corners = Math.min(32, radius * 2.25)
  const pill = Math.max(0, corners - 6)

  function onKey(index: number, event: { key: string; preventDefault: () => void }) {
    const next = { ArrowRight: (index + 1) % 4, ArrowLeft: (index + 3) % 4, Home: 0, End: 3 }
    if (event.key === ' ') {
      event.preventDefault()
      onChange(routes[index]!)
      return
    }
    if (!Object.prototype.hasOwnProperty.call(next, event.key)) return
    event.preventDefault()
    const target = next[event.key as keyof typeof next]
    refs.current[target]?.focus()
    onChange(routes[target]!)
  }

  return (
    <View style={[styles.dock, {
      backgroundColor: dark ? '#27272a' : '#fff', borderRadius: corners,
      borderColor: dark ? '#404046' : '#e8e8ec',
    }]}>
      <View
        role="tablist"
        accessibilityLabel={label}
        onLayout={e => setWidth(e.nativeEvent.layout.width)}
        style={styles.row}
      >
        {width > 0 && (
          <Animated.View aria-hidden style={[styles.marker, {
            width: markerWidth, transform: [{ translateX: x }],
            backgroundColor: accent, borderRadius: pill,
          }]} />
        )}
        {routes.map((key, index) => {
          const active = selected === index
          const amount = motion.weights[index]!
          const title = labels?.[key] ?? titles[index]!
          const reveal = amount.interpolate({
            inputRange: [0.2, 1], outputRange: [0, 1], extrapolate: 'clamp',
          })
          const color = active ? ink : inactive
          const keyboard = Platform.OS === 'web' ? {
            onKeyDown: (event: Parameters<typeof onKey>[1]) => onKey(index, event),
          } : {}
          return (
            <Animated.View key={key} style={[styles.slot, {
              flexBasis: Animated.multiply(amount, extra),
            }]}>
              <Pressable
                {...keyboard}
                role="tab"
                ref={node => { refs.current[index] = node }}
                tabIndex={active ? 0 : -1}
                accessibilityLabel={title}
                aria-selected={active}
                onPress={() => onChange(key)}
                style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.tab, {
                  borderRadius: pill, outlineColor: active ? ink : inactive, outlineOffset: -3, opacity: pressed ? 0.75 : 1,
                  backgroundColor: !width && active ? accent : !active && hovered ? (dark ? '#39393e' : '#f1f1f3') : 'transparent',
                }]}
              >
                <Glyph name={key} color={color} />
                <Animated.View aria-hidden style={[styles.caption, {
                  width: Animated.multiply(amount, compact ? 40 : 45),
                  opacity: reveal,
                }]}>
                  <Text style={[styles.label, { color, fontSize: compact ? 12 : 13 }]} numberOfLines={1}>
                    {title}
                  </Text>
                </Animated.View>
              </Pressable>
            </Animated.View>
          )
        })}
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [tab, select] = useState<TabKey>('home')
  return <FluidTabs {...theme} value={tab} onChange={select} />
}

const styles = StyleSheet.create({
  dock: {
    width: '100%', maxWidth: 340, padding: 6, borderWidth: 1,
    boxShadow: '0px 8px 20px rgba(0,0,0,0.07), 0px 2px 4px rgba(0,0,0,0.04)',
  },
  row: { flexDirection: 'row', height: 48 },
  marker: { position: 'absolute', top: 0, bottom: 0, left: 0, pointerEvents: 'none' },
  slot: { flexGrow: 1, flexShrink: 1, minWidth: 0 },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  caption: { overflow: 'hidden', justifyContent: 'center' },
  label: { fontWeight: '600', letterSpacing: -0.3, marginLeft: 5, minWidth: 52 },
  glyph: { width: 22, height: 22, alignItems: 'center', justifyContent: 'center' },
  roof: {
    position: 'absolute', width: 16, height: 16, top: 4.5, borderTopWidth: 2,
    borderLeftWidth: 2, borderTopLeftRadius: 4, transform: [{ rotate: '45deg' }],
  },
  house: {
    position: 'absolute', width: 17.5, height: 11.5, bottom: 1, borderWidth: 2,
    borderTopWidth: 0, borderBottomLeftRadius: 4, borderBottomRightRadius: 4,
  },
  door: { width: 2, height: 6, bottom: 1.5, position: 'absolute', borderRadius: 2 },
  lens: { width: 16, height: 16, borderRadius: 8, borderWidth: 2.1, position: 'absolute', left: 1, top: 1 },
  handle: {
    width: 9, height: 2.3, borderRadius: 2, position: 'absolute',
    transform: [{ rotate: '45deg' }], right: 0, bottom: 3.9,
  },
  pulse: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  bar: { width: 2.5, borderRadius: 2 },
  head: { position: 'absolute', width: 10.5, height: 10.5, borderRadius: 6, borderWidth: 2, top: 0.5 },
  shoulders: {
    width: 18, height: 8, borderWidth: 2, borderTopLeftRadius: 8, borderTopRightRadius: 8,
    borderBottomWidth: 0, position: 'absolute', bottom: 1,
  },
})
