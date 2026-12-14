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

// Category: Actions
// https://riffui.com/components/progress-button/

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

// Preserve the hue of thin indicators when the accent approaches the surface.
function indicatorColor(hex: string, darkSurface: boolean) {
  if (!/^#[a-f\d]{6}$/i.test(hex)) return hex
  const channels = [1, 3, 5].map(i => {
    const n = parseInt(hex.slice(i, i + 2), 16) / 255
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
  })
  const level = channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
  const target = darkSurface ? Math.max(level, 0.26) : Math.min(level, 0.21)
  if (target === level) return hex
  const end = darkSurface ? 1 : 0
  return '#' + channels.map(n => {
    const linear = n + (end - n) * (target - level) / (end - level)
    const srgb = linear <= 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055
    return Math.round(255 * srgb).toString(16).padStart(2, '0')
  }).join('')
}

export type ProgressButtonProps = Theme & {
  value: number
  running: boolean
  onPress: () => void
  label?: string
}

export function ProgressButton({ value, running, onPress, label = 'Download', ...theme }: ProgressButtonProps) {
  const c = colors(theme)
  const progress = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0
  const fill = useTween(progress, 100, true)
  const action = progress === 1 ? 'Reset' : running ? 'Pause' : progress > 0 ? 'Resume' : label
  const percentage = Math.round(progress * 100) + '%'
  return (
    <Pressable
      role="button" accessibilityLabel={Platform.OS === 'web' ? undefined : action + ", " + percentage} onPress={onPress}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.button, {
        borderRadius: c.radius, backgroundColor: c.ink, opacity: pressed ? 0.87 : hovered ? 0.95 : 1, outlineColor: c.ink,
      }]}
    >
      <View style={styles.labels}>
        <View style={{ flexDirection: 'row', gap: 9, alignItems: 'center', flexShrink: 1 }}>
          <View aria-hidden style={{ width: 14, height: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 3 }}>
            {running && progress < 1 ? [0, 1].map(key => (
              <View key={key} style={{ width: 3, height: 12, borderRadius: 1.5, backgroundColor: c.surface }} />
            )) : progress === 1 ? (
              <View style={{ width: 7, height: 12, borderRightWidth: 2, borderBottomWidth: 2, borderColor: c.surface, transform: [{ rotate: '45deg' }] }} />
            ) : (
              <View style={{ borderLeftWidth: 10, borderLeftColor: c.surface, borderTopWidth: 6, borderBottomWidth: 6, borderColor: 'transparent' }} />
            )}
          </View>
          <Text style={[styles.text, { color: c.surface }]}>{action}</Text>
        </View>
        <Text style={[styles.percent, { color: c.surface }]}>{percentage}</Text>
      </View>
      <View style={[styles.track, { backgroundColor: c.dark ? '#e5e5e7' : '#414143' }]}>
        <Animated.View style={{ backgroundColor: indicatorColor(c.accent, !c.dark), height: 5, borderRadius: 4,
          width: fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
        }} />
      </View>
    </Pressable>
  )
}

export function Example(theme: Theme = {}) {
  const [running, run] = React.useState(false)
  const [amount, setAmount] = React.useState(0)
  const finished = amount === 1
  React.useEffect(() => {
    if (!running || finished) return
    const id = setInterval(() => setAmount(n => Math.min(1, Math.round(n * 40 + 1) / 40)), 100)
    return () => clearInterval(id)
  }, [running, finished])
  return (
    <ProgressButton {...theme} label="Run demo" value={amount} running={running && amount < 1}
      onPress={() => {
        if (amount === 1) { run(false); setAmount(0) }
        else run(!running)
      }} />
  )
}

const styles = StyleSheet.create({
  button: { width: '100%', maxWidth: 248, alignSelf: 'center', paddingHorizontal: 18, paddingVertical: 15, overflow: 'hidden', gap: 12 },
  labels: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  text: { fontSize: 15, fontWeight: '600', flexShrink: 1 },
  percent: { fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] },
  track: { height: 5, borderRadius: 4, overflow: 'hidden' },
})
