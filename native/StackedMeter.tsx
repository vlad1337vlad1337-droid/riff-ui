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
// https://riffui.com/components/stacked-meter/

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

export type StackedMeterProps = Theme & {
  title: string
  data: readonly Segment[]
  selected: number
  onSelect: (index: number) => void
  unit?: string
}

export function StackedMeter({ title, data, selected, onSelect, unit = '', ...theme }: StackedMeterProps) {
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
  const display = (d: Segment) => d.value.toLocaleString('en-US') + (unit ? ' ' + unit : '')
  return (
    <View style={[card(c), { padding: 11, gap: 6 }]}>
      <View style={{ margin: 5, gap: 4 }}>
        <Text style={{ color: c.ink, fontSize: 15, fontWeight: '600' }}>{title}</Text>
        <Text style={{ color: c.ink, fontSize: 26, letterSpacing: -1, fontWeight: '700' }}>
          {total.toLocaleString('en-US')}{unit && ' ' + unit}
        </Text>
        {total > 0 && !!active && <Animated.Text accessibilityLiveRegion="polite"
          style={[reveal, { color: c.muted, fontSize: 13 }]}>
          {active.label} · {(share(active) * 100).toFixed(1)}% of total
        </Animated.Text>}
      </View>
      <View aria-hidden style={{ flexDirection: 'row', height: 25, borderRadius: Math.min(c.radius, 10), overflow: 'hidden', backgroundColor: c.line, marginHorizontal: 5 }}>
        {data.map((d, i) => share(d) === 0 ? null : (
          <View key={i} style={{
            flex: share(d), opacity: index === i ? 1 : 0.93, backgroundColor: tint(i), overflow: 'hidden',
            borderLeftWidth: i ? 2 : 0, borderColor: c.surface, flexDirection: 'row', gap: 6,
          }}>
            {index === i && Array.from({ length: 36 }, (_, j) => <View key={j} style={{
              width: 2, height: 32, backgroundColor: '#fff', opacity: 0.38, transform: [{ rotate: '29deg' }],
            }} />)}
          </View>
        ))}
      </View>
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
    { label: 'Photos', value: 36 },
    { label: 'Music', value: 18 },
    { label: 'Files', value: 10 },
  ]
  return <StackedMeter {...theme} title="Storage" unit="GB" data={data} selected={index} onSelect={set} />
}
