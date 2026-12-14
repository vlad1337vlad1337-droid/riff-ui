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
// https://riffui.com/components/chat-loader/

import { useEffect, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent, radius,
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

export type ChatLoaderProps = Theme & {
  label?: string
  onStop?: () => void
}

export function ChatLoader({ label = 'Thinking', onStop, ...theme }: ChatLoaderProps) {
  const c = palette(theme)
  const reduced = useReducedMotion()
  const [phase] = useState(() => new Animated.Value(0))
  useEffect(() => {
    if (reduced) return phase.setValue(0)
    const wave = Animated.loop(Animated.timing(phase, {
      toValue: 1, duration: 1100, easing: Easing.linear, isInteraction: false,
      useNativeDriver: Platform.OS !== 'web',
    }))
    wave.start()
    return () => wave.stop()
  }, [phase, reduced])
  return (
    <View style={[s.loader, {
      backgroundColor: c.surface, borderColor: c.line, borderRadius: c.radius + 8,
      paddingRight: onStop ? 4 : 18,
    }]}>
      <View aria-hidden style={[s.row, { gap: 4 }]}>
        {[0.08, 0.23, 0.38].map(start => {
          const scale = phase.interpolate({
            inputRange: [start, start + 0.17, start + 0.36], outputRange: [1, 1.85, 1], extrapolate: 'clamp',
          })
          return <Animated.View key={start} style={[s.dot, {
            backgroundColor: c.accent, transform: [{ scaleY: scale }],
          }]} />
        })}
      </View>
      <Text role="status" style={[s.label, { color: c.text }]}>{label}</Text>
      {onStop && (
        <Pressable
          role="button" accessibilityLabel="Stop response" onPress={onStop}
          style={({ pressed }) => [s.iconButton, { opacity: pressed ? 0.7 : 1 }]}
        >
          <View style={[s.cancel, { backgroundColor: c.soft }]}>
            <View style={{ width: 11, height: 11, borderRadius: 3, backgroundColor: c.text }} />
          </View>
        </Pressable>
      )}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const c = palette(theme)
  const [busy, run] = useState(true)
  return busy ? <ChatLoader {...theme} onStop={() => run(false)} /> : (
    <Pressable role="button" onPress={() => run(true)} style={{ minHeight: 52, justifyContent: 'center', paddingHorizontal: 14, borderRadius: c.radius }}>
      <Text style={{ color: c.text }}>Replay animation</Text>
    </Pressable>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  iconButton: { width: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  dot: { width: 6, height: 6, borderRadius: 4 },
  loader: { paddingLeft: 18, paddingVertical: 3, minHeight: 52, borderWidth: 1, flexDirection: 'row', gap: 11, alignItems: 'center', alignSelf: 'center' },
  cancel: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
})
