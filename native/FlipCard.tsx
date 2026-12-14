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

// Category: Display
// https://riffui.com/components/flip-card/

import { useEffect, useState, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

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

function useTween(value: number, duration = 220) {
  const reduced = useReducedMotion()
  const [mix] = useState(() => new Animated.Value(value))
  useEffect(() => {
    if (reduced) {
      mix.setValue(value)
      return
    }
    const animation = Animated.timing(mix, {
      toValue: value, duration, easing: Easing.out(Easing.cubic), useNativeDriver: false,
    })
    animation.start()
    return () => animation.stop()
  }, [value, duration, mix, reduced])
  return mix
}

export type FlipCardProps = Theme & {
  front: ReactNode
  back: ReactNode
  flipped: boolean
  onFlip: (flipped: boolean) => void
  label: string
}

export function FlipCard({ front, back, label, flipped, onFlip, ...theme }: FlipCardProps) {
  const c = palette(theme)
  const angle = useTween(flipped ? 1 : 0, 400)
  return (
    <Pressable
      role="button" accessibilityLabel={Platform.OS === 'web' ? undefined : label} accessibilityHint="Activate to turn the card over"
      aria-pressed={flipped} onPress={() => onFlip(!flipped)}
      style={({ pressed }) => ({
        width: '100%', maxWidth: 312, alignSelf: 'center', borderRadius: c.radius,
        outlineColor: c.ink, outlineOffset: 3, opacity: pressed ? 0.9 : 1,
      })}
    >
      <View>
        {[front, back].map((face, i) => (
          <Animated.View key={i} aria-hidden={Boolean(i) !== flipped}
            style={[
              i ? StyleSheet.absoluteFill : undefined,
              {
                backgroundColor: i ? c.ink : c.surface, borderRadius: c.radius, minHeight: 178, padding: 18,
                justifyContent: 'space-between', gap: 12, overflow: 'hidden', backfaceVisibility: 'hidden',
                opacity: angle.interpolate({
                  inputRange: [0, 0.495, 0.505, 1], outputRange: i ? [0, 0, 1, 1] : [1, 1, 0, 0],
                }),
                transform: [
                  { perspective: 700 },
                  { rotateY: angle.interpolate({
                    inputRange: [0, 1], outputRange: i ? ['-180deg', '0deg'] : ['0deg', '180deg'],
                  }) },
                ],
              },
            ]}>
            {!i && <>
              <View pointerEvents="none" style={[StyleSheet.absoluteFill, {
                backgroundColor: c.accent, opacity: c.dark ? 0.19 : 0.14,
              }]} />
              <View pointerEvents="none" style={[StyleSheet.absoluteFill, {
                borderRadius: c.radius, borderColor: c.ink, borderWidth: 1, opacity: 0.13,
              }]} />
            </>}
            {face}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View aria-hidden style={{ flexDirection: 'row', gap: 4 }}>
                {[0, 1].map(dot => <View key={dot} style={{
                  height: 6, width: dot === i ? 15 : 6, borderRadius: 3,
                  backgroundColor: i ? c.surface : c.ink, opacity: dot === i ? 1 : 0.5,
                }} />)}
              </View>
              <Text style={{ fontSize: 12, fontWeight: '600', color: i ? c.surface : c.ink }}>Tap to flip</Text>
            </View>
          </Animated.View>
        ))}
      </View>
    </Pressable>
  )
}

export function Example(theme: Theme = {}) {
  const [flipped, set] = useState(false)
  const c = palette(theme)
  const makeFace = (language: string, word: string, color: string) => (
    <View style={{ gap: 22 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ color, flex: 1, fontSize: 13, fontWeight: '600' }}>{language}</Text>
        <View aria-hidden style={{ flexDirection: 'row', gap: 3, alignItems: 'center', marginRight: 3 }}>
          {[12, 19, 14].map(height => (
            <View key={height} style={{
              width: 4, height, borderRadius: 2, backgroundColor: c.accent, transform: [{ skewX: '-18deg' }],
            }} />
          ))}
        </View>
      </View>
      <Text style={{ color, fontSize: 31, fontWeight: '700', letterSpacing: -1.2 }}>{word}</Text>
    </View>
  )
  return <FlipCard {...theme} flipped={flipped} onFlip={set}
    label={(flipped ? 'English Moonlight' : 'Italian Chiaro di luna') + ' Tap to flip'}
    front={makeFace('Italian', 'Chiaro di luna', c.ink)}
    back={makeFace('English', 'Moonlight', c.surface)}
  />
}
