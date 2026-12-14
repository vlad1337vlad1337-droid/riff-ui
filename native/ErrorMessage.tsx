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
// https://riffui.com/components/error-message/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

type TouchState = { pressed: boolean; hovered?: boolean }
type Theme = { accent?: string; dark?: boolean; radius?: number }

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent, radius, dark,
    text: dark ? '#f6f6f7' : '#171719',
    muted: dark ? '#c1c1c5' : '#606067',
    line: dark ? '#4a4a50' : '#dddddf',
    input: dark ? '#898991' : '#88888e',
    focus: dark ? '#d2d2d7' : '#46464a',
    surface: dark ? '#252527' : '#fff',
    soft: dark ? '#343438' : '#f1f1f3',
    danger: dark ? '#ffa8a2' : '#ad2921',
  }
}

// Use black or white text with the stronger contrast against a six-digit hex fill.
function foreground(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const n = parseInt(hex.slice(i, i + 2), 16) / 255
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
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
      media.addEventListener?.('change', update)
      return () => media.removeEventListener?.('change', update)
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
  const [progress] = useState(() => new Animated.Value(1))
  const previous = useRef(key)
  useEffect(() => {
    const changed = key !== previous.current
    previous.current = key
    if (!changed || reduced) return progress.setValue(1)
    progress.setValue(0)
    const animation = Animated.timing(progress, {
      toValue: 1, duration: 180, easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    })
    animation.start()
    return () => animation.stop()
  }, [key, progress, reduced])
  return {
    opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }),
    transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [4, 0] }) }],
  }
}

export type ErrorMessageProps = Theme & {
  message?: string
  actionLabel?: string
  onAction?: () => void
}

export function ErrorMessage({ message, actionLabel = 'Retry', onAction, ...theme }: ErrorMessageProps) {
  const c = palette(theme)
  const motion = useReveal(message || '')
  if (!message) return null
  return (
    <Animated.View style={[s.card, motion, {borderRadius: c.radius + 4, borderColor: c.dark ? '#82423c' : '#f3c7c3',
      backgroundColor: c.dark ? '#381f1d' : '#fff3f1'}]}>
      <View style={[s.row, {gap: 9, alignItems: 'flex-start'}]}>
        <View aria-hidden style={[s.mark, {backgroundColor: c.danger}]}>
          <Text style={[s.markText, {color: foreground(c.danger)}]}>!</Text>
        </View>
        <Text role="alert" style={[s.small, s.fill, {color: c.danger, fontWeight: '600'}]}>{message}</Text>
      </View>
      {!!onAction && (
        <Pressable role="button" onPress={onAction} style={({ pressed, hovered }: TouchState) => [s.action, {
          borderRadius: c.radius, backgroundColor: c.accent, opacity: pressed ? 0.92 : hovered ? 0.96 : 1,
        }]}>
          <Text style={[s.label, {color: foreground(c.accent)}]}>{actionLabel}</Text>
        </Pressable>
      )}
    </Animated.View>
  )
}

export function Example(theme: Theme = {}) {
  const c = palette(theme)
  const [error, setError] = useState(true)
  if (error) return (
    <ErrorMessage {...theme} message="Draft could not be saved." actionLabel="Dismiss"
      onAction={() => setError(false)} />
  )
  return (
    <Pressable role="button" onPress={() => setError(true)}
      style={{padding: 14, borderRadius: c.radius, backgroundColor: c.surface}}>
      <Text style={{color: c.text}}>Replay save error</Text>
    </Pressable>
  )
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 312, borderWidth: 1, padding: 12, gap: 10, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  fill: { flex: 1, minWidth: 0 },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  small: { fontSize: 13, lineHeight: 18, flexShrink: 1 },
  mark: { width: 19, height: 19, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  markText: { fontWeight: '700', fontSize: 12 },
  action: { paddingVertical: 9, paddingHorizontal: 12, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
})
