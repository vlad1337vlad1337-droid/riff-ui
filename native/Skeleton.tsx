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
// https://riffui.com/components/skeleton/

import { useEffect, useState, type ReactNode } from 'react'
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
      minHeight: 44, minWidth: 144, paddingHorizontal: 16, alignSelf: 'center', justifyContent: 'center',
      borderRadius: c.radius, backgroundColor: c.ink, opacity: pressed ? 0.8 : 1,
    })}>
      <Text style={{ color: c.surface, fontSize: 14, fontWeight: '600', textAlign: 'center' }}>{label}</Text>
    </Pressable>
  )
}

export type SkeletonProps = Theme & {
  loading: boolean
  children?: ReactNode
  label?: string
  height?: number
  width?: number | `${number}%`
}

export function Skeleton({ loading, children, label = 'Loading', width = '100%', height = 18, ...theme }: SkeletonProps) {
  const c = palette(theme)
  const opacity = usePulse(loading)
  if (!loading) return <>{children}</>
  return (
    <Animated.View accessible accessibilityLabel={label} aria-busy role="status"
      style={{ opacity, width, height, borderRadius: c.radius, backgroundColor: c.line, overflow: 'hidden' }}>
      <View style={{ flex: 1, backgroundColor: c.accent, opacity: 0.08 }} />
    </Animated.View>
  )
}

export function Example(theme: Theme = {}) {
  const [loading, set] = useState(true)
  const c = palette(theme)
  return (
    <View style={card(c)}>
      <Skeleton {...theme} loading={loading} height={20}>
        <Text style={{ fontSize: 15, lineHeight: 20, color: c.ink, fontWeight: '600' }}>Design systems digest</Text>
      </Skeleton>
      <Action label={loading ? 'Reveal content' : 'Show loading'} press={() => set(!loading)} theme={theme} />
    </View>
  )
}
