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

// Category: Inputs
// https://riffui.com/components/focus-dial/

import * as React from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

type TouchState = { pressed: boolean; hovered?: boolean }
// Non-button roles in React Native Web need an explicit Space shortcut.
const spaceKey = Platform.OS === 'web' ? {
  onKeyDown(e: { key: string; repeat?: boolean; currentTarget: { click(): void; tagName: string }; preventDefault(): void }) {
    if (e.key !== ' ' || e.currentTarget.tagName === 'BUTTON') return
    e.preventDefault()
    if (!e.repeat) e.currentTarget.click()
  },
} : {}

type Theme = { accent?: string; dark?: boolean; radius?: number }

// Preserve the hue of thin indicators when the accent approaches the surface.
function indicatorColor(hex: string, darkSurface: boolean) {
  if (!/^#[a-f\d]{6}$/i.test(hex)) return hex
  const channels = [1, 3, 5].map(i => {
    const n = parseInt(hex.slice(i, i + 2), 16) / 255
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
  })
  const level = channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
  const target = darkSurface ? Math.max(level, 0.16) : Math.min(level, 0.29)
  if (target === level) return hex
  const end = darkSurface ? 1 : 0
  return '#' + channels.map(n => {
    const linear = n + (end - n) * (target - level) / (end - level)
    const srgb = linear <= 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055
    return Math.round(255 * srgb).toString(16).padStart(2, '0')
  }).join('')
}

export type FocusDialProps = Theme & {
  durations?: readonly [number, number, number]
  onComplete?: () => void
}

const defaults = [5, 25, 50] as const
const pad = (value: number) => String(value).padStart(2, '0')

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

const ticks = Array.from({ length: 60 }, (_, i) => {
  const major = i % 5 === 0
  const height = major ? 20 : 13
  const width = major ? 4 : 3
  const angle = i * Math.PI / 30
  const orbit = 79 - height / 2
  return {
    height, width,
    top: 80 - height / 2 - orbit * Math.cos(angle),
    left: 80 - width / 2 + orbit * Math.sin(angle),
    transform: [{ rotate: i * 6 + 'deg' }],
  }
})

const Scale = React.memo(function Scale({ count, accent, dark }: { count: number; accent: string; dark: boolean }) {
  return (
    <View aria-hidden style={StyleSheet.absoluteFill}>
      {ticks.map((tick, i) => (
        <View key={i} style={[styles.tick, tick, {
          backgroundColor: i < count ? accent : dark ? '#4a4a4a' : '#dedede',
          opacity: i % 5 === 0 ? 1 : 0.77,
        }]} />
      ))}
    </View>
  )
})

function SecondHand({ deadline, elapsed, accent }: { deadline: number | null; elapsed: number; accent: string }) {
  const reduced = useReducedMotion()
  const [turn] = React.useState(() => new Animated.Value(0))
  const seconds = Math.floor(elapsed / 1000)
  // Run one continuous sweep. An ordinary tick does not restart this animation.
  const snapshot = deadline && !reduced ? 0 : seconds
  React.useEffect(() => {
    if (!deadline || reduced) {
      turn.setValue(snapshot / 60)
      return
    }
    // Bound the native animation to one revolution even for very long sessions.
    const start = ((Date.now() - deadline) % 60000) / 60000
    turn.setValue(start)
    const sweep = Animated.loop(Animated.timing(turn, {
      toValue: start + 1, duration: 60000, easing: Easing.linear,
      isInteraction: false, useNativeDriver: Platform.OS !== 'web',
    }))
    sweep.start()
    return () => sweep.stop()
  }, [deadline, snapshot, turn, reduced])

  return (
    <Animated.View aria-hidden style={[StyleSheet.absoluteFill, {
      transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }],
    }]}>
      <View style={[styles.hand, { backgroundColor: accent }]} />
    </Animated.View>
  )
}

export function FocusDial({
  durations = defaults, onComplete, accent = '#ff5425', dark = false, radius = 14,
}: FocusDialProps) {
  const options = durations.map((n, i) => Number.isInteger(n) && n >= 1 && n <= 99 ? n : defaults[i]!)
  const [selected, setSelected] = React.useState(1)
  const total = options[selected]! * 60000
  const [deadline, setDeadline] = React.useState<number | null>(null)
  const [left, setLeft] = React.useState(total)
  const callback = React.useRef(onComplete)
  React.useEffect(() => { callback.current = onComplete }, [onComplete])
  React.useEffect(() => {
    setDeadline(null)
    setLeft(total)
  }, [total])

  // A deadline keeps time even if a backgrounded app misses timer callbacks.
  React.useEffect(() => {
    if (deadline === null) return
    const id = setInterval(() => {
      const remaining = Math.max(0, deadline - Date.now())
      setLeft(last => Math.ceil(last / 1000) === Math.ceil(remaining / 1000) ? last : remaining)
      if (remaining === 0) {
        clearInterval(id)
        setDeadline(null)
        callback.current?.()
      }
    }, 250)
    return () => clearInterval(id)
  }, [deadline])

  const running = deadline !== null
  const seconds = Math.ceil(left / 1000)
  const status = seconds === 0 ? 'Done' : !running && left < total ? 'Paused' : 'Focus'
  const action = running ? 'Pause' : seconds === 0 ? 'Restart' : left === total ? 'Start' : 'Resume'
  const signal = indicatorColor(accent, dark)
  const surface = dark ? '#202020' : '#fff'
  const ink = dark ? '#fafafa' : '#171717'
  const muted = dark ? '#bcbcbc' : '#656565'
  const soft = dark ? '#343434' : '#f3f3f4'

  function toggle() {
    if (deadline === null) {
      const duration = left || total
      setLeft(duration)
      setDeadline(Date.now() + duration)
    } else {
      const remaining = Math.max(0, deadline - Date.now())
      setDeadline(null)
      setLeft(remaining)
      if (!remaining) callback.current?.()
    }
  }

  return (
    <View style={[styles.card, {
      backgroundColor: surface, borderColor: dark ? '#393939' : '#e8e8e8', borderRadius: radius,
    }]}>
      <View role="radiogroup" accessibilityLabel="Session length" style={styles.row}>
        {options.map((minutes, index) => (
          <Pressable
            key={index}
            role="radio" {...spaceKey}
            accessibilityLabel={minutes + (minutes === 1 ? ' minute' : ' minutes')}
            aria-checked={selected === index}
            disabled={running}
            aria-disabled={running}
            onPress={() => {
              if (index !== selected) {
                setSelected(index)
                setLeft(minutes * 60000)
              }
            }}
            style={({ pressed, hovered }: TouchState) => [styles.option, {
              borderRadius: radius, outlineColor: ink, outlineOffset: -3,
              backgroundColor: !running && (pressed || hovered) ? soft : 'transparent',
            }]}
          >
            <Text style={{ color: selected === index ? ink : muted, fontSize: 13, opacity: running && selected !== index ? 0.7 : 1, fontWeight: selected === index ? '700' : '500' }}>
              {minutes} min
            </Text>
            {selected === index && <View style={[styles.underline, { backgroundColor: signal }]} />}
          </Pressable>
        ))}
      </View>
      <View style={styles.dial}>
        <Scale count={Math.ceil(left / total * 60)} dark={dark} accent={signal} />
        <SecondHand deadline={deadline} elapsed={total - left} accent={signal} />
        <Text accessibilityLiveRegion="polite" style={[styles.status, { color: muted }]}>{status}</Text>
        <Text role="timer" style={[styles.time, { color: ink }]} maxFontSizeMultiplier={1.2}>
          {pad(Math.floor(seconds / 60))}:{pad(seconds % 60)}
        </Text>
      </View>
      <View style={styles.row}>
        <Pressable
          role="button"
          accessibilityLabel={action + ' timer'}
          onPress={toggle}
          style={({ pressed, hovered }: TouchState) => [styles.start, {
            backgroundColor: ink, borderRadius: radius * 1.6, opacity: pressed ? 0.85 : hovered ? 0.86 : 1, outlineColor: ink,
          }]}
        >
          {running ? (
            <View style={styles.pause}>
              <View style={[styles.bar, { backgroundColor: surface }]} />
              <View style={[styles.bar, { backgroundColor: surface }]} />
            </View>
          ) : <View style={[styles.triangle, { borderLeftColor: surface }]} />}
          <Text style={[styles.action, { color: surface }]}>{action}</Text>
        </Pressable>
        <Pressable
          role="button"
          accessibilityLabel="Reset timer"
          onPress={() => { setDeadline(null); setLeft(total) }}
          style={({ pressed, hovered }: TouchState) => [styles.reset, {
            backgroundColor: soft, borderRadius: radius * 1.6, opacity: pressed ? 0.75 : hovered ? 0.86 : 1, outlineColor: ink,
          }]}
        >
          <View style={[styles.resetArrow, { borderColor: ink, borderLeftColor: 'transparent' }]} />
          <View style={[styles.resetTip, { borderColor: ink }]} />
        </Pressable>
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  return <FocusDial {...theme} durations={[5, 25, 50]}/>
}

const styles = StyleSheet.create({
  card: { alignSelf: 'center', width: '100%', maxWidth: 292, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16, gap: 16, borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  option: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  underline: { position: 'absolute', bottom: 2, width: 18, height: 3, borderRadius: 2 },
  dial: { width: 160, height: 160, alignSelf: 'center', justifyContent: 'center', alignItems: 'center' },
  tick: { position: 'absolute', borderRadius: 3 },
  hand: { position: 'absolute', width: 6, height: 6, top: 26, left: 77, borderRadius: 3 },
  status: { fontWeight: '600', letterSpacing: 1.4, fontSize: 12, textTransform: 'uppercase', marginBottom: 1 },
  time: { fontSize: 33, fontWeight: '600', letterSpacing: -1.6, fontVariant: ['tabular-nums'] },
  start: { minHeight: 48, flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  action: { fontSize: 15, fontWeight: '600', letterSpacing: -0.3 },
  pause: { flexDirection: 'row', gap: 3 },
  bar: { height: 12, width: 4, borderRadius: 1 },
  triangle: { borderWidth: 0, borderLeftWidth: 10, borderTopWidth: 6, borderBottomWidth: 6, borderColor: 'transparent' },
  reset: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  resetArrow: { width: 17, height: 17, borderWidth: 2, borderRadius: 9, transform: [{ rotate: '-22deg' }] },
  resetTip: { position: 'absolute', top: 14, left: 16, width: 7, height: 7, borderLeftWidth: 2, borderBottomWidth: 2 },
})
