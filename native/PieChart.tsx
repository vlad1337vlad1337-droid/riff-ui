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

// Category: Charts
// https://riffui.com/components/pie-chart/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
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
  const limit = dark ? 0.265 : 0.228
  if (dark ? y >= limit : y <= limit) return hex
  return '#' + rgb.map(c => {
    const v = dark ? c + (1 - c) * (limit - y) / (1 - y) : c * limit / y
    const srgb = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055
    return Math.round(255 * srgb).toString(16).padStart(2, '0')
  }).join('')
}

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

export type Segment = { label: string; value: number; color?: string }

export type PieChartProps = Theme & {
  title: string
  data: readonly Segment[]
  selected: number
  onSelect: (index: number) => void
}

// Intersect two rotating semicircles. Split large sectors into halves to avoid SVG dependencies.
function Sector({ diameter, start, sweep, color }: {
  diameter: number; start: number; sweep: number; color: string
}) {
  const r = diameter / 2
  if (sweep <= 0) return null
  return (
    <>
      {[0, 180].map(offset => {
        const angle = Math.min(180, sweep - offset)
        if (angle <= 0) return null
        return (
          <View key={offset} style={[StyleSheet.absoluteFill, {
            transform: [{ rotate: (start + offset) + 'deg' }],
          }]}>
            <View style={{ left: r, width: r, height: diameter, overflow: 'hidden' }}>
              <View style={{ left: -r, width: diameter, height: diameter, transform: [{ rotate: angle + 'deg' }] }}>
                <View style={{ width: r, height: diameter, overflow: 'hidden' }}>
                  <View style={{ width: diameter, height: diameter, borderRadius: r, backgroundColor: color }} />
                </View>
              </View>
            </View>
          </View>
        )
      })}
    </>
  )
}

export function PieChart({ title, data, selected, onSelect, ...theme }: PieChartProps) {
  const c = palette(theme)
  const index = Math.max(0, Math.min(data.length - 1, selected))
  const active = data[index]
  const reveal = useReveal(index)
  const total = data.reduce((sum, item) => sum + Math.max(0, item.value), 0)
  // Avoid assigning a second purple or green series when the accent is already close.
  const primary = markColor(c.accent, c.dark)
  const swatches = c.dark
    ? ['#a78dff', '#44cbb0', '#ff9764', '#61a4f5', '#fa84b3', '#abb2be']
    : ['#7652d9', '#00836d', '#cb5600', '#3169c4', '#bb3475', '#6b7280']
  const colors = [primary, ...swatches.filter(color => {
    const delta = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) - parseInt(primary.slice(i, i + 2), 16))
    return !Number.isFinite(delta[0]) || Math.hypot(...delta) > 96
  })]
  const tint = (i: number) => data[i]?.color || colors[i % colors.length]!
  const share = (d: Segment) => total ? Math.max(0, d.value) / total : 0
  const display = (d: Segment) => d.value.toLocaleString('en-US')
  let angle = 0
  const sectors = data.map(d => {
    const start = angle
    const sweep = share(d) * 360
    angle += sweep
    return { start, sweep }
  })
  return (
    <View style={[card(c), { padding: 11, gap: 8 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', margin: 4, gap: 4 }}>
        <Text style={{ flex: 1, color: c.ink, fontSize: 15, fontWeight: '700', letterSpacing: -0.3 }}>{title}</Text>
        <Animated.Text accessibilityLiveRegion="polite" style={[reveal, { color: c.ink, fontSize: 18, fontWeight: '700' }]}>
          {active ? (share(active) * 100).toFixed(1) + '%' : '–'}
        </Animated.Text>
      </View>
      {total > 0 ? (
        <Pressable role="button" accessibilityLabel="Inspect slice" accessibilityHint="Activate to cycle through slices"
          style={{ width: 138, height: 138, alignSelf: 'center' }}
          onPress={e => {
            const { locationX: x, locationY: y } = e.nativeEvent
            if (!Number.isFinite(x + y) || Math.hypot(x - 69, y - 69) > 69) return onSelect((index + 1) % data.length)
            const a = (Math.atan2(x - 69, 69 - y) * 180 / Math.PI + 360) % 360
            const selectedSlice = sectors.findIndex(s => s.start <= a && a < s.start + s.sweep)
            if (selectedSlice >= 0) onSelect(selectedSlice)
          }}>
          <View pointerEvents="none" aria-hidden style={{ position: 'absolute', top: 5, left: 5, width: 128, height: 128 }}>
            {sectors.map(({ start, sweep }, i) => {
              const middle = (start + sweep / 2) * Math.PI / 180
              const lift = index === i && sweep < 360 ? 5 : 0
              const gap = sweep >= 360 ? 0 : Math.min(1.65, sweep * 0.1)
              return (
                <View key={i} style={[StyleSheet.absoluteFill, { transform: [
                  { translateX: lift * Math.sin(middle) }, { translateY: -lift * Math.cos(middle) },
                ] }]}>
                  <Sector diameter={128} start={start + gap / 2} sweep={sweep - gap} color={tint(i)} />
                </View>
              )
            })}
          </View>
        </Pressable>
      ) : <Text style={{ color: c.muted, padding: 8 }}>No readings</Text>}
      <View role="radiogroup" accessibilityLabel={title} style={{ gap: 1 }}>
        {data.map((d, i) => (
          <Pressable key={i} role="radio" aria-checked={i === index} onPress={() => onSelect(i)}
            style={({ pressed }) => ({
              minHeight: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, gap: 8,
              backgroundColor: pressed || i === index ? c.soft : 'transparent', borderRadius: Math.min(c.radius, 12),
            })}>
            <View style={{ width: 10, height: 10, backgroundColor: tint(i), borderRadius: 4 }} />
            <Text style={{ flex: 1, color: c.ink, fontWeight: i === index ? '700' : '500', fontSize: 13 }}>{d.label}</Text>
            {i === index && <View aria-hidden style={{ width: 10, height: 6, marginTop: -2, borderLeftWidth: 2, borderBottomWidth: 2, borderColor: c.ink, transform: [{ rotate: '-45deg' }] }} />}
            <Text style={{ color: c.ink, fontVariant: ['tabular-nums'], fontSize: 13 }}>{display(d)}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [index, set] = useState(0)
  const data = [
    { label: 'Search', value: 1184 },
    { label: 'Direct', value: 752 },
    { label: 'Social', value: 464 },
  ]
  return <PieChart {...theme} title="Traffic sources" data={data} selected={index} onSelect={set} />
}
