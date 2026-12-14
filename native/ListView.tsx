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
// https://riffui.com/components/list-view/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, Text, View } from 'react-native'
import type { ViewStyle } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

// Preserve the chosen hue while keeping small marks distinct from their background.
function markColor(hex: string, dark: boolean) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex
  const rgb = [1, 3, 5].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  const y = 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!
  const limit = dark ? 0.2 : 0.294
  if (dark ? y >= limit : y <= limit) return hex
  return '#' + rgb.map(c => {
    const v = dark ? c + (1 - c) * (limit - y) / (1 - y) : c * limit / y
    const srgb = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055
    return Math.round(255 * srgb).toString(16).padStart(2, '0')
  }).join('')
}

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent: markColor(accent, dark), radius, dark,
    ink: dark ? '#fbfbfb' : '#171717',
    muted: dark ? '#bcbcc2' : '#656568',
    surface: dark ? '#202022' : '#fff',
    soft: dark ? '#333335' : '#f3f3f5',
    line: dark ? '#3d3d40' : '#e8e8eb',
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

function useReveal(key: string | number | boolean) {
  const reduced = useReducedMotion()
  const [amount] = useState(() => new Animated.Value(1))
  const prior = useRef(key)
  useEffect(() => {
    const changed = prior.current !== key
    prior.current = key
    if (reduced || !changed) {
      amount.setValue(1)
      return
    }
    amount.setValue(0)
    const anim = Animated.timing(amount, {
      toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web',
    })
    anim.start()
    return () => anim.stop()
  }, [amount, key, reduced])
  return {
    opacity: amount.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1] }),
  }
}

function card(c: ReturnType<typeof palette>): ViewStyle {
  return {
    width: '100%', maxWidth: 312, alignSelf: 'center', backgroundColor: c.surface,
    borderRadius: c.radius, borderColor: c.line, borderWidth: 1, padding: 16, gap: 14,
  }
}

// Keep the surrounding controls steady while text wraps or list items change.
function AutoHeight({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion()
  const [height] = useState(() => new Animated.Value(0))
  const [size, setSize] = useState<number>()
  const ready = useRef(false)
  useEffect(() => {
    if (size === undefined) return
    if (reduced || !ready.current) {
      height.setValue(size)
      ready.current = true
      return
    }
    const animation = Animated.timing(height, {
      toValue: size, duration: 190, easing: Easing.out(Easing.cubic), useNativeDriver: false,
    })
    animation.start()
    return () => animation.stop()
  }, [height, size, reduced])
  return (
    <Animated.View style={{ overflow: 'hidden', height: ready.current ? height : undefined }}>
      <View style={{ flexShrink: 0 }} onLayout={e => setSize(Math.ceil(e.nativeEvent.layout.height))}>
        {children}
      </View>
    </Animated.View>
  )
}

export type ListItem = { id: string; title: string; detail?: string }

function Selector({ theme, labels, selected, change }: {
  theme: Theme; labels: readonly string[]; selected: number; change: (index: number) => void
}) {
  const c = palette(theme)
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {labels.map((label, i) => (
        <Pressable key={i} role="button" aria-pressed={i === selected} onPress={() => change(i)}
          style={({ pressed }) => ({
            flex: 1, minHeight: 44, padding: 3, alignItems: 'center', justifyContent: 'center',
            backgroundColor: i === selected ? c.ink : c.soft, opacity: pressed ? 0.8 : 1, borderRadius: c.radius,
          })}>
          <Text style={{ textAlign: 'center', fontSize: 13, fontWeight: '600', color: i === selected ? c.surface : c.ink }}>{label}</Text>
        </Pressable>
      ))}
    </View>
  )
}

export type ListViewProps = Theme & {
  items: readonly ListItem[]
  saved: readonly string[]
  onSave: (ids: string[]) => void
}

export function ListView({ items, saved, onSave, ...theme }: ListViewProps) {
  const c = palette(theme)
  const [filter, setFilter] = useState(0)
  const reveal = useReveal(filter)
  const visible = filter ? items.filter(row => saved.includes(row.id)) : items
  return (
    <View style={[card(c), { padding: 10, gap: 6 }]}>
      <Selector theme={theme} labels={['All', 'Saved (' + saved.length + ')']} selected={filter} change={setFilter} />
      <AutoHeight>
        <Animated.View style={reveal}>
          {!visible.length && <Text style={{ color: c.muted, padding: 12, fontSize: 14 }}>{filter ? 'No saved items' : 'No items'}</Text>}
          {visible.map(({ id, title, detail }, i) => {
            const active = saved.includes(id)
            return (
              <Pressable key={id} role="button" accessibilityHint="Toggle saved item" aria-pressed={active}
                onPress={() => onSave(active ? saved.filter(v => v !== id) : [...saved, id])}
                style={({ pressed }) => ({
                  flexDirection: 'row', minHeight: 54, gap: 12, alignItems: 'center', paddingVertical: 9, paddingHorizontal: 6,
                  outlineOffset: -3, borderRadius: c.radius * 0.6, borderTopColor: c.line, borderTopWidth: i ? 1 : 0, opacity: pressed ? 0.75 : 1,
                })}>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={{ fontSize: 15, fontWeight: '600', color: c.ink }}>{title}</Text>
                  {!!detail && <Text style={{ fontSize: 13, color: c.muted }}>{detail}</Text>}
                </View>
                <View aria-hidden style={{
                  width: 16, height: 20, borderWidth: 1.7, borderColor: active ? c.accent : c.muted,
                  backgroundColor: active ? c.accent : c.surface, borderTopLeftRadius: 4, borderTopRightRadius: 4,
                }}>
                  <View style={{
                    position: 'absolute', width: 11, height: 11, bottom: -7, alignSelf: 'center', transform: [{ rotate: '45deg' }],
                    borderTopWidth: 1.7, borderLeftWidth: 1.7, borderColor: active ? c.accent : c.muted, backgroundColor: c.surface,
                  }} />
                </View>
              </Pressable>
            )
          })}
        </Animated.View>
      </AutoHeight>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [saved, setSaved] = useState(['b'])
  const items = [
    { id: 'a', title: 'Soft edges', detail: 'Design · 5 min' },
    { id: 'b', title: 'Quiet motion', detail: 'Animation · 7 min' },
    { id: 'c', title: 'Fluid grids', detail: 'Layout · 4 min' },
  ]
  return <ListView {...theme} items={items} saved={saved} onSave={setSaved} />
}
