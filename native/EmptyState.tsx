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

// Category: Feedback
// https://riffui.com/components/empty-state/

import { useEffect, useRef, useState, type ReactNode } from 'react'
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
    opacity: amount.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
    transform: [{ translateY: amount.interpolate({ inputRange: [0, 1], outputRange: [5, 0] }) }],
  }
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
      minHeight: 44, paddingHorizontal: 16, alignSelf: 'center', justifyContent: 'center',
      borderRadius: c.radius, backgroundColor: c.ink, opacity: pressed ? 0.8 : 1,
    })}>
      <Text style={{ color: c.surface, fontSize: 14, fontWeight: '600', textAlign: 'center' }}>{label}</Text>
    </Pressable>
  )
}

export type EmptyStateProps = Theme & {
  title: string
  description: string
  action?: { label: string; press: () => void }
  artwork?: ReactNode
}

export function EmptyState({ title, description, action, artwork, ...theme }: EmptyStateProps) {
  const c = palette(theme)
  const reveal = useReveal(title)
  return (
    <Animated.View style={[card(c), reveal, { alignItems: 'center', paddingVertical: 22 }]}>
      {artwork || (
        <View aria-hidden style={{ width: 90, height: 70 }}>
          {[-1, 0, 1].map(i => <View key={i} style={{
            width: 38, height: 43, borderRadius: 7, position: 'absolute', top: i ? 6 : 1,
            left: 26 + i * 16, backgroundColor: i ? c.soft : c.surface, borderColor: c.line,
            borderWidth: 1.5, transform: [{ rotate: (i * 21 - 5) + 'deg' }], gap: 4, padding: 6,
          }}>
            {[19, 13].map(width => <View key={width} style={{ width, height: 3, backgroundColor: c.muted, opacity: 0.42, borderRadius: 2 }} />)}
          </View>)}
          <View style={{ position: 'absolute', bottom: 1, left: 5, width: 80, height: 38, backgroundColor: c.accent, borderRadius: 8, alignItems: 'center', padding: 8 }}>
            <View style={{ width: 24, height: 4, backgroundColor: inkOn(c.accent), borderRadius: 4 }} />
          </View>
        </View>
      )}
      <View style={{ gap: 5 }}>
        <Text style={{ color: c.ink, textAlign: 'center', fontWeight: '700', fontSize: 18, letterSpacing: -0.55 }}>{title}</Text>
        <Text style={{ color: c.muted, textAlign: 'center', fontSize: 14, lineHeight: 20 }}>{description}</Text>
      </View>
      {action && <Action label={action.label} press={action.press} theme={theme} />}
    </Animated.View>
  )
}

export function Example(theme: Theme = {}) {
  const [added, add] = useState(false)
  const c = palette(theme)
  return added ? (
    <View style={[card(c), { minHeight: 224, alignItems: 'center', justifyContent: 'center' }]}>
      <View style={{ width: 54, height: 66, borderRadius: 10, backgroundColor: c.accent, padding: 10 }}>
        {[30, 22, 26].map(width => <View key={width} style={{ width, height: 2, marginBottom: 5, borderRadius: 2, backgroundColor: inkOn(c.accent) }} />)}
      </View>
      <Text role="status" style={{ color: c.ink, fontSize: 16, fontWeight: '600' }}>Untitled notebook</Text>
      <Action label="Undo" press={() => add(false)} theme={theme} />
    </View>
  ) : (
    <EmptyState {...theme} title="No notebooks yet" description="Keep sketches and ideas in one place."
      action={{ label: 'New notebook', press: () => add(true) }} />
  )
}
