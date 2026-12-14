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
// https://riffui.com/components/trend-chip/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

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

export type TrendChipProps = Theme & {
  percent: number
  label?: string
  onPress?: () => void
}

export function TrendChip({ percent, label, onPress, ...theme }: TrendChipProps) {
  const c = palette(theme)
  const reveal = useReveal(percent)
  const text = (percent > 0 ? '+' : '') + percent.toFixed(1) + '%'
  const color = percent < 0 ? c.accent : percent === 0 ? c.muted : '#08ad7e'
  const content = (
    <Animated.View style={[reveal, {
      alignItems: 'center', flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 8,
      borderRadius: c.radius, gap: 7, overflow: 'hidden', backgroundColor: c.surface,
    }]}>
      <View aria-hidden style={[StyleSheet.absoluteFill, { backgroundColor: color, opacity: c.dark ? 0.23 : 0.14 }]} />
      <View aria-hidden style={{ width: 15, height: 15, transform: [{ rotate: percent < 0 ? '45deg' : percent === 0 ? '0deg' : '-45deg' }] }}>
        <View style={{ position: 'absolute', width: 15, top: 6.5, height: 2, borderRadius: 1, backgroundColor: c.ink }} />
        <View style={{ position: 'absolute', width: 9, height: 9, right: 1, top: 3, borderRightWidth: 2, borderTopWidth: 2, borderColor: c.ink, transform: [{ rotate: '45deg' }] }} />
      </View>
      <Text style={{ color: c.ink, fontSize: 14, fontVariant: ['tabular-nums'], fontWeight: '700' }}>{text}</Text>
      {!!label && <Text style={{ color: c.ink, fontSize: 13, flexShrink: 1 }}>{label}</Text>}
    </Animated.View>
  )
  return onPress ?
    <Pressable role="button" onPress={onPress} style={{ minHeight: 44, justifyContent: 'center', borderRadius: c.radius }}>{content}</Pressable> :
    content
}

export function Example(theme: Theme = {}) {
  const [period, set] = useState(0)
  return <TrendChip {...theme} percent={[12.4, -5.8, 0][period]!}
    label={['this week', 'this month', 'today'][period]} onPress={() => set((period + 1) % 3)} />
}
