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
// https://riffui.com/components/bar-chart/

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
  const limit = dark ? 0.27 : 0.23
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

export type Reading = { label: string; value: number }

export type BarChartProps = Theme & {
  title: string
  data: readonly Reading[]
  fit?: boolean
  unit?: string
  selected: number
  onSelect: (index: number) => void
}

function Bar({ reading, maximum, unit, active, select, c }: {
  reading: Reading; maximum: number; unit: string; active: boolean
  select: () => void; c: ReturnType<typeof palette>
}) {
  const length = useTween(Math.max(0, Math.min(1, reading.value / maximum)))
  const mix = useTween(active ? 1 : 0.48, 160)
  return (
    <Pressable role="radio" aria-checked={active} onPress={select}
      style={{ minHeight: 49, justifyContent: 'center', gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
        <Text style={{ color: c.ink, flex: 1, fontSize: 13, fontWeight: active ? '700' : '500' }}>{reading.label}</Text>
        <Text style={{ color: active ? c.ink : c.muted, fontSize: 13, fontVariant: ['tabular-nums'] }}>
          {unit==='$'?'$':''}{reading.value.toLocaleString('en-US')}{unit && unit!=='$' && ' ' + unit}
        </Text>
      </View>
      <View style={{ backgroundColor: c.soft, borderRadius: c.radius, height: 12 }}>
        <Animated.View style={{
          width: length.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }), overflow: 'hidden',
          height: 12, borderRadius: c.radius,
        }}>
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: mix, backgroundColor: c.accent }]} />
          <View style={{ position: 'absolute', right: 0, width: 5, height: 12, backgroundColor: c.accent }} />
          {active && <View aria-hidden style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 5, transform: [{ skewX: '-24deg' }] }}>
            {Array.from({ length: 90 }, (_, i) => <View key={i} style={{ width: 2, height: 12, opacity: 0.28, backgroundColor: '#fff' }} />)}
          </View>}
        </Animated.View>
      </View>
    </Pressable>
  )
}

export function BarChart({ title, data, selected, onSelect, unit = '', fit=false, ...theme }: BarChartProps) {
  const c = palette(theme)
  const maximum = Math.max(1, ...data.map(d => d.value))
  const total = data.reduce((sum, d) => sum + d.value, 0)
  const active = data[selected]
  const reveal = useReveal(selected)
  return (
    <View style={[card(c), { gap: 7 }, fit&&{maxWidth:'100%'}]}>
      <Text style={{ color: c.ink, fontWeight: '600', fontSize: 16, letterSpacing: -0.4 }}>{title}</Text>
      <View role="radiogroup" accessibilityLabel={title}>
        {data.map((reading, i) => <Bar key={i} reading={reading} maximum={maximum} unit={unit}
          active={selected === i} select={() => onSelect(i)} c={c} />)}
      </View>
      <Animated.Text accessibilityLiveRegion="polite" style={[reveal, { color: c.muted, fontSize: 13, lineHeight: 17 }]}>
        {active && total > 0 ? active.label + ' · ' + (active.value / total * 100).toFixed(1) + '% of total' : 'No readings'}
      </Animated.Text>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [index, set] = useState(0)
  const devices = [
    { label: 'Phone', value: 4820 },
    { label: 'Desktop', value: 2635 },
    { label: 'Tablet', value: 1490 },
  ]
  return <BarChart {...theme} title="Views by device" data={devices} selected={index} onSelect={set} />
}
