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
// https://riffui.com/components/text-shimmer/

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

export type TextShimmerProps = Theme & {
  text: string
  active?: boolean
  duration?: number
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

// The two nested views move in opposite directions, so the highlight
// sweeps across whole glyphs without splitting grapheme clusters.
export function TextShimmer({ text, active = true, duration = 1750, ...theme }: TextShimmerProps) {
  const c = colors(theme)
  const [width, measure] = React.useState(0)
  const phase = useCycle(active, Math.max(600, duration))
  const shift = phase.interpolate({ inputRange: [0, 0.8, 1], outputRange: [-58, width + 12, width + 12] })
  return (
    <View role="status" accessibilityLiveRegion="polite" style={styles.message}>
      <View aria-hidden style={[styles.spark, { backgroundColor: c.accent, borderRadius: Math.min(c.radius, 4) }]} />
      <View style={styles.textBox} onLayout={e => measure(e.nativeEvent.layout.width)}>
        <Text numberOfLines={1} style={[styles.text, { color: c.muted }]}>{text}</Text>
        {width > 0 && active && (
          <Animated.View aria-hidden style={[styles.clip, { transform: [{ translateX: shift }] }]}>
            <Animated.View style={{ width, transform: [{ translateX: Animated.multiply(shift, -1) }] }}>
              <Text numberOfLines={1} style={[styles.text, { color: c.ink }]}>{text}</Text>
            </Animated.View>
          </Animated.View>
        )}
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [active, run] = React.useState(true)
  return (
    <View style={[styles.preview, { backgroundColor: c.surface, borderRadius: c.radius, borderColor: c.line }]}>
      <TextShimmer {...theme} active={active} text="Drafting a reply" />
      <Pressable role="button" onPress={() => run(!active)}
        style={[styles.button, { borderRadius: c.radius, backgroundColor: c.soft }]}>
        <View style={styles.symbol}>
          {active ? [0, 1].map(key => (
            <View key={key} style={[styles.pause, { backgroundColor: c.ink }]} />
          )) : <View style={[styles.play, { borderLeftColor: c.ink }]} />}
        </View>
        <Text style={{ color: c.ink, fontWeight: '600', fontSize: 14 }}>{active ? 'Pause' : 'Resume'}</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  message: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 11, maxWidth: '100%' },
  spark: { width: 12, height: 12, transform: [{ rotate: '45deg' }] },
  textBox: { flexShrink: 1, overflow: 'hidden' },
  text: { fontSize: 17, fontWeight: '600', letterSpacing: -0.5 },
  clip: { position: 'absolute', top: 0, left: 0, width: 48, overflow: 'hidden', pointerEvents: 'none' },
  preview: { width: '100%', maxWidth: 262, alignItems: 'center', gap: 18, paddingHorizontal: 14, paddingVertical: 22, borderWidth: 1 },
  button: { minWidth: 112, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  symbol: { width: 14, height: 14, flexDirection: 'row', gap: 3, alignItems: 'center', justifyContent: 'center' },
  pause: { width: 3, height: 11, borderRadius: 1 },
  play: { borderWidth: 0, borderLeftWidth: 9, borderTopWidth: 6, borderBottomWidth: 6, borderColor: 'transparent' },
})
