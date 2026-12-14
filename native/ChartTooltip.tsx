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
// https://riffui.com/components/chart-tooltip/

import { useEffect, useState } from 'react'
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

export type Sample = { label: string; value: number }

export type ChartTooltipProps = Theme & {
  data: readonly Sample[]
  unit?: string
  selected: number
  onSelect: (index: number) => void
}

export function ChartTooltip({ data, unit = '', selected, onSelect, ...theme }: ChartTooltipProps) {
  const c = palette(theme)
  const [width, setWidth] = useState(186)
  const tip = Math.min(114, width)
  const active = data[selected]
  const max = Math.max(...data.map(p => p.value), 1)
  const center = width * (selected + 0.5) / Math.max(1, data.length)
  const left = Math.max(0, Math.min(center - tip / 2, width - tip))
  const height = (value: number) => 4 + 108 * Math.max(0, value) / max
  const tipLeft = useTween(left, 170)
  const tipBottom = useTween(height(active?.value ?? 0) + 41, 170)
  const pointer = useTween(center - left - 5, 170)
  if (!data.length) return null
  return (
    <View style={[card(c), { padding: 12 }]}>
      <View style={{ height: 188, flexDirection: 'row', alignItems: 'flex-end' }}
        onLayout={e => setWidth(e.nativeEvent.layout.width)}>
        {[29, 65, 101, 137].map(bottom => (
          <View key={bottom} style={{ position: 'absolute', width: '100%', height: 1, backgroundColor: c.line, bottom }} />
        ))}
        {data.map(({ label, value }, i) => (
          <Pressable role="button" key={i} aria-pressed={i === selected} accessibilityLabel={label + ', ' + value + unit}
            onPress={() => onSelect(i)} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
            <View style={{
              width: '62%', height: height(value), borderRadius: c.radius * 0.55,
              backgroundColor: selected === i ? c.accent : c.muted, opacity: selected === i ? 1 : c.dark ? 0.6 : 0.76,
            }} />
            <Text style={{ lineHeight: 29, color: i === selected ? c.ink : c.muted, fontSize: 12, fontWeight: '600' }}>{label}</Text>
          </Pressable>
        ))}
        {active && <Animated.View pointerEvents="none"
          style={[{
            position: 'absolute', left: tipLeft, bottom: tipBottom, paddingVertical: 7, paddingHorizontal: 5,
            borderRadius: c.radius * 0.7, backgroundColor: c.ink, width: tip, alignItems: 'center',
          }]}>
          <Animated.View style={{
            position: 'absolute', width: 10, height: 10, bottom: -4, left: pointer, backgroundColor: c.ink,
            transform: [{ rotate: '45deg' }],
          }} />
          <Text aria-live="polite" style={{ color: c.surface, fontSize: 13, fontWeight: '600' }}>{active.label} · {active.value}{unit}</Text>
        </Animated.View>}
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [index, setIndex] = useState(2)
  const data = [
    { label: 'Mon', value: 21 }, { label: 'Tue', value: 45 }, { label: 'Wed', value: 64 },
    { label: 'Thu', value: 37 }, { label: 'Fri', value: 53 },
  ]
  return <ChartTooltip {...theme} data={data} selected={index} onSelect={setIndex} unit=" min" />
}
