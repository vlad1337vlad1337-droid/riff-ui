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
// https://riffui.com/components/agent-progress/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, Text, View } from 'react-native'
import type { ViewStyle } from 'react-native'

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

function inkOn(hex: string) {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? '#000' : '#fff'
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

function usePulse(active: boolean) {
  const reduced = useReducedMotion()
  const [opacity] = useState(() => new Animated.Value(1))
  useEffect(() => {
    if (!active || reduced) {
      opacity.setValue(1)
      return
    }
    const cycle = Animated.loop(Animated.sequence([0.38, 1].map(toValue => Animated.timing(opacity, {
      toValue, duration: 710, easing: Easing.inOut(Easing.sin), isInteraction: false, useNativeDriver: Platform.OS !== 'web',
    }))))
    cycle.start()
    return () => cycle.stop()
  }, [active, opacity, reduced])
  return opacity
}

function card(c: ReturnType<typeof palette>): ViewStyle {
  return {
    width: '100%', maxWidth: 312, alignSelf: 'center', backgroundColor: c.surface,
    borderRadius: c.radius, borderColor: c.line, borderWidth: 1, padding: 16, gap: 14,
  }
}

function Action({ label, press, theme }: { label: string; press: () => void; theme: Theme }) {
  const c = palette(theme)
  return (
    <Pressable role="button" onPress={press} style={({ pressed }) => ({
      minHeight: 44, minWidth: 95, paddingHorizontal: 12, alignSelf: 'center', justifyContent: 'center',
      borderRadius: c.radius, backgroundColor: c.ink, opacity: pressed ? 0.8 : 1,
    })}>
      <Text style={{ color: c.surface, fontSize: 14, fontWeight: '600', textAlign: 'center' }}>{label}</Text>
    </Pressable>
  )
}

export type AgentProgressProps = Theme & {
  title: string
  steps: readonly string[]
  completed: number
  running: boolean
  onToggle: () => void
  onRestart?: () => void
}

export function AgentProgress({ title, steps, completed, running, onToggle, onRestart, ...theme }: AgentProgressProps) {
  const c = palette(theme)
  const index = Math.max(0, Math.min(steps.length, Math.floor(completed)))
  const done = index === steps.length
  const opacity = usePulse(running && !done)
  const reveal = useReveal(index)
  const status = done ? 'Complete' : running ? 'Running' : index ? 'Paused' : 'Ready'
  return (
    <View style={[card(c), { gap: 12 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Text style={{ fontSize: 16, letterSpacing: -0.5, flex: 1, fontWeight: '700', color: c.ink }}>{title}</Text>
        <Text style={{ fontSize: 13, color: c.muted }}>{index} / {steps.length}</Text>
      </View>
      <View role="progressbar" aria-valuenow={index} aria-valuemax={steps.length} aria-valuemin={0} accessibilityLabel={title} accessibilityValue={{ min: 0, now: index, max: steps.length }}
        style={{ flexDirection: 'row', gap: 4 }}>
        {steps.map((_, i) => <Animated.View key={i} style={{
          height: 5, borderRadius: 5, flex: 1, opacity: i === index ? opacity : 1,
          backgroundColor: i < index || (i === index && running) ? c.accent : c.line,
        }} />)}
      </View>
      <View style={{ gap: 10 }}>
        {steps.map((step, i) => (
          <Animated.View key={i} style={[i === index && reveal, { flexDirection: 'row', alignItems: 'center', gap: 9 }]}>
            <View aria-hidden style={{
              width: 18, height: 18, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
              borderWidth: 1.5, borderColor: i <= index ? c.accent : c.muted, backgroundColor: i < index ? c.accent : c.surface,
            }}>
              {i < index && <View style={{
                width: 9, height: 5, borderBottomWidth: 2, borderLeftWidth: 2, borderColor: inkOn(c.accent),
                transform: [{ rotate: '-45deg' }], marginTop: -2,
              }} />}
              {i === index && <Animated.View style={{ width: 8, height: 8, borderRadius: 5, backgroundColor: c.accent, opacity }} />}
            </View>
            <Text style={{ color: i <= index ? c.ink : c.muted, fontWeight: i === index ? '600' : '400', flex: 1, fontSize: 14 }}>{step}</Text>
          </Animated.View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Text aria-live="polite" accessibilityLabel={status + ', ' + (steps[index] ?? title)} style={{ flex: 1, color: c.muted, fontSize: 13 }}>{status}</Text>
        {done ? onRestart && <Action label="Run again" theme={theme} press={onRestart} /> :
          <Action theme={theme} label={running ? 'Pause' : index ? 'Resume' : 'Start'} press={onToggle} />}
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [completed, setCompleted] = useState(0)
  const [running, setRunning] = useState(false)
  const steps = ['Read notes', 'Group ideas', 'Draft outline']
  useEffect(() => {
    if (!running || completed >= steps.length) return
    const timer = setTimeout(() => setCompleted(n => n + 1), 1100)
    return () => clearTimeout(timer)
  }, [running, completed, steps.length])
  return (
    <AgentProgress {...theme} title="Brief assistant" steps={steps} completed={completed} running={running}
      onToggle={() => setRunning(v => !v)} onRestart={() => { setCompleted(0); setRunning(true) }} />
  )
}
