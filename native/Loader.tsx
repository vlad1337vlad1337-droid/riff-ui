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

// Category: AI
// https://riffui.com/components/loader/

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
      // Defer OS preference changes so a page with many mounted previews can update safely.
      let timer: ReturnType<typeof setTimeout> | undefined
      const changed = () => {
        if (timer !== undefined) clearTimeout(timer)
        timer = setTimeout(update, 0)
      }
      media.addEventListener?.('change', changed)
      return () => { if (timer !== undefined) clearTimeout(timer); media.removeEventListener?.('change', changed) }
    }
    let live = true
    const update = (value: boolean) => { if (live) setReduced(value) }
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', update)
    AccessibilityInfo.isReduceMotionEnabled().then(update, () => update(true))
    return () => { live = false; sub.remove() }
  }, [])
  return reduced
}

export type LoaderProps = Theme & {
  label?: string
  active?: boolean
}

function useCycle(active: boolean, duration: number) {
  const reduced = useReducedMotion()
  const [phase] = React.useState(() => new Animated.Value(0))
  React.useEffect(() => {
    phase.setValue(0)
    if (!active || reduced) return
    const cycle = Animated.loop(Animated.timing(phase, {
      toValue: 1, duration, isInteraction: false,
      easing: Easing.linear, useNativeDriver: Platform.OS !== 'web',
    }))
    cycle.start()
    return () => cycle.stop()
  }, [active, reduced, duration, phase])
  return phase
}

export function Loader({ label = 'Processing', active = true, ...theme }: LoaderProps) {
  const c = colors(theme)
  const phase = useCycle(active, 1300)
  return (
    <View role="status" accessibilityLiveRegion="polite" style={[styles.loader, {
      borderRadius: c.radius, backgroundColor: c.surface, borderColor: c.line,
    }]}>
      <View aria-hidden style={styles.levels}>
        {[12, 19, 25, 30, 25, 19, 12].map((height, i) => {
          const start = 0.075 * i
          const scale = phase.interpolate({
            inputRange: [start, start + 0.2, start + 0.4, start + 0.52],
            outputRange: [0.66, 1.15, 0.42, 0.66], extrapolate: 'clamp',
          })
          return <Animated.View key={i} style={[styles.level, {
            height, backgroundColor: c.accent, transform: [{ scaleY: scale }],
          }]} />
        })}
      </View>
      <Text style={{ color: c.ink, fontSize: 15, fontWeight: '600', letterSpacing: -0.3, flexShrink: 1 }}>{label}</Text>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [active, run] = React.useState(true)
  return (
    <View style={{ alignItems: 'center', minWidth: 170, maxWidth: '100%', gap: 7 }}>
      <Loader {...theme} label={active ? 'Reading notes' : 'Paused'} active={active} />
      <Pressable role="button" onPress={() => run(!active)} style={styles.button}>
        <Text style={{ color: c.muted, fontWeight: '600', fontSize: 14 }}>{active ? 'Pause' : 'Resume'}</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  loader: { flexDirection: 'row', maxWidth: '100%', alignItems: 'center', gap: 13, paddingHorizontal: 19, paddingVertical: 13, borderWidth: 1 },
  levels: { flexDirection: 'row', alignItems: 'center', gap: 2.5, height: 36 },
  level: { width: 3.5, borderRadius: 2 },
  button: { minHeight: 44, minWidth: 90, alignItems: 'center', justifyContent: 'center' },
})
