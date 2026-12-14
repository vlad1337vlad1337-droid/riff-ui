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

// Category: Navigation
// https://riffui.com/components/step-indicator/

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

function inkOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? '#000' : '#fff'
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

export type StepIndicatorProps = Theme & {
  steps: readonly string[]
  value: number
  onChange: (index: number) => void
  label?: string
}

export function StepIndicator({ steps, value, onChange, label = 'Steps', ...theme }: StepIndicatorProps) {
  const c = colors(theme)
  const index = Math.max(0, Math.min(steps.length - 1, value))
  const mix = useTween(index / Math.max(1, steps.length - 1), 230, true)
  if (!steps.length) return null
  return (
    <View role="group" accessibilityLabel={label} style={styles.row}>
      {steps.length > 1 && (
        <View aria-hidden style={[styles.path, {
          left: `${50 / steps.length}%`, right: `${50 / steps.length}%`, backgroundColor: c.line,
        }]}>
          <Animated.View style={{ backgroundColor: c.accent, height: 3, width: mix.interpolate({
            inputRange: [0, 1], outputRange: ['0%', '100%'],
          }) }} />
        </View>
      )}
      {steps.map((step, i) => (
        <Pressable
          key={i} role="button" onPress={() => onChange(i)}
          accessibilityLabel={i < index ? step + ', complete' : Platform.OS === 'web' ? undefined :
            (i + 1) + ' ' + step + (i === index ? ', current step' : '')}
          {...(Platform.OS === 'web' && i === index ? { 'aria-current': 'step' } : {})}
          style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.step, {
            opacity: pressed ? 0.8 : 1, backgroundColor: hovered ? c.soft : 'transparent',
            outlineColor: c.ink, borderRadius: c.radius * 0.65,
          }]}
        >
          <View style={[styles.disc, {
            backgroundColor: i <= index ? c.accent : c.soft, borderRadius: c.radius * 1.4,
          }]}>
            {i < index ? <View style={[styles.check, { borderColor: inkOn(c.accent) }]} /> :
              <Text style={{ color: i === index ? inkOn(c.accent) : c.ink, fontWeight: '700' }}>{i + 1}</Text>}
          </View>
          <Text style={[styles.label, { color: i === index ? c.ink : c.muted, fontWeight: i === index ? '700' : '500' }]}>{step}</Text>
        </Pressable>
      ))}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [step, go] = React.useState(1)
  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.line, borderRadius: c.radius }]}>
      <StepIndicator {...theme} steps={['Flight', 'Seat', 'Review']} value={step} onChange={go} />
      <Text role="status" style={{ color: c.ink, fontSize: 15, textAlign: 'center', fontWeight: '600' }}>
        {['Rome to Berlin', '14A · Window', 'Rome to Berlin · 14A'][step]}
      </Text>
      <Pressable role="button" onPress={() => go((step + 1) % 3)}
        style={({ pressed }) => [styles.next, { opacity: pressed ? 0.84 : 1, backgroundColor: c.ink, borderRadius: c.radius }]}>
        <Text style={{ color: c.surface, fontWeight: '600' }}>{step === 2 ? 'Start over' : 'Continue'}</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  card: { width: '100%', maxWidth: 288, borderWidth: 1, padding: 14, gap: 20 },
  row: { width: '100%', flexDirection: 'row', justifyContent: 'center' },
  path: { height: 3, position: 'absolute', top: 15, overflow: 'hidden' },
  step: { flex: 1, alignItems: 'center', gap: 7 },
  disc: { width: 33, height: 33, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 12, textAlign: 'center' },
  check: { width: 13, height: 7, borderBottomWidth: 2, borderLeftWidth: 2, marginTop: -3, transform: [{ rotate: '-45deg' }] },
  next: { alignItems: 'center', minHeight: 44, justifyContent: 'center' },
})
