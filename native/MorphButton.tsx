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
// https://riffui.com/components/morph-button/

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

export type MorphButtonProps = Theme & {
  active: boolean
  onChange: (active: boolean) => void
  startLabel?: string
  stopLabel?: string
}

export function MorphButton({
  active, onChange, startLabel = 'Play', stopLabel = 'Stop', ...theme
}: MorphButtonProps) {
  const c = colors(theme)
  const mix = useTween(active ? 1 : 0, 230, true)
  const width = mix.interpolate({ inputRange: [0, 1], outputRange: [56, 160] })
  return (
    <Animated.View style={{ width, maxWidth: '100%' }}>
      <Pressable
        role="button" accessibilityLabel={active ? stopLabel : startLabel}
        onPress={() => onChange(!active)}
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.control, {
          borderRadius: c.radius * 2, backgroundColor: c.ink, outlineColor: c.ink, opacity: pressed ? 0.83 : hovered ? 0.92 : 1,
        }]}
      >
        <Animated.View style={[styles.start, { opacity: Animated.subtract(1, mix) }]}>
          <View style={[styles.triangle, { borderLeftColor: c.surface }]} />
        </Animated.View>
        <Animated.View style={[styles.stop, {
          opacity: mix.interpolate({ inputRange: [0, 0.45, 1], outputRange: [0, 0, 1] }),
        }]}>
          <View style={[styles.square, { backgroundColor: c.accent }]} />
          <Text style={[styles.label, { color: c.surface }]} numberOfLines={1}>{stopLabel}</Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  )
}

export function Example(theme: Theme = {}) {
  const [active, setActive] = React.useState(false)
  const [seconds, setSeconds] = React.useState(0)
  React.useEffect(() => {
    if (!active) return
    const start = Date.now()
    const id = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 250)
    return () => clearInterval(id)
  }, [active])
  return (
    <View style={{ alignItems: 'center', gap: 12, width: '100%' }}>
      <Text style={[styles.clock, { color: colors(theme).ink }]}>
        {String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}
      </Text>
      <MorphButton {...theme} active={active} startLabel="Start stopwatch" stopLabel="Stop timer"
        onChange={next => { if (next) setSeconds(0); setActive(next) }} />
    </View>
  )
}

const styles = StyleSheet.create({
  clock: { fontSize: 30, fontWeight: '600', letterSpacing: -1.2, fontVariant: ['tabular-nums'] },
  control: { height: 56, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  start: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  triangle: { borderWidth: 0, borderLeftWidth: 15, marginLeft: 4, borderTopWidth: 10, borderBottomWidth: 10, borderColor: 'transparent' },
  stop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, width: 148 },
  square: { width: 13, height: 13, borderRadius: 3 },
  label: { fontSize: 15, fontWeight: '600', flexShrink: 1 },
})
