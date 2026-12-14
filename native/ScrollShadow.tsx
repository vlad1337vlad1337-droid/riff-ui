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
// https://riffui.com/components/scroll-shadow/

import * as React from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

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

export type ScrollShadowProps = Theme & {
  label: string
  children: React.ReactNode
  height?: number
}

function Edge({ top, visible, dark }: { top: boolean; visible: boolean; dark: boolean }) {
  const amount = useTween(visible ? 1 : 0, 130)
  const rgb = dark ? '32,32,32' : '255,255,255'
  const gradient = 'linear-gradient(' + (top ? 180 : 0) + 'deg, rgba(' + rgb + ',1) 0%, rgba(' + rgb + ',0) 100%)'
  const effect = Platform.OS === 'web' ? { backgroundImage: gradient } : { experimental_backgroundImage: gradient }
  return <Animated.View aria-hidden style={[styles.edge, {
    ...effect, opacity: amount, ...(top ? { top: 0 } : { bottom: 0 }),
  }]} />
}

export function ScrollShadow({ label, children, height = 205, ...theme }: ScrollShadowProps) {
  const c = colors(theme)
  const [length, setLength] = React.useState(0)
  const [offset, setOffset] = React.useState(0)
  return (
    <View style={[styles.frame, { height, borderRadius: c.radius, backgroundColor: c.surface, borderColor: c.line }]}>
      <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={false}
        accessibilityLabel={label}
        tabIndex={0} role="region"
        onContentSizeChange={(_, size) => setLength(size)}
        scrollEventThrottle={32}
        onScroll={event => setOffset(event.nativeEvent.contentOffset.y)}
        style={{ outlineColor: c.ink, outlineOffset: -3 }}
        contentContainerStyle={{ paddingVertical: 8, paddingHorizontal: 10 }}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
      <Edge top visible={offset > 2} dark={c.dark} />
      <Edge top={false} visible={offset + height < length} dark={c.dark} />
    </View>
  )
}

const cities = ['Tokyo', 'Lisbon', 'Paris', 'Berlin', 'Vancouver', 'Nairobi', 'Miami', 'Seattle']

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [city, choose] = React.useState('Lisbon')
  return (
    <ScrollShadow {...theme} label="Cities">
      <View role="radiogroup" accessibilityLabel="Choose a city">
        {cities.map(name => (
          <Pressable
            key={name} role="radio" accessibilityLabel={name} aria-checked={city === name}
            onPress={() => choose(name)}
            style={({ pressed }) => [styles.city, {
              borderRadius: Math.max(0, c.radius - 6),
              backgroundColor: name === city || pressed ? c.soft : 'transparent',
            }]}
          >
            <Text style={{ color: c.ink, fontWeight: name === city ? '600' : '400', fontSize: 15 }}>{name}</Text>
            {name === city && <View style={[styles.check, { borderColor: c.accent }]} />}
          </Pressable>
        ))}
      </View>
    </ScrollShadow>
  )
}

const styles = StyleSheet.create({
  frame: { width: '100%', maxWidth: 276, overflow: 'hidden', borderWidth: 1 },
  edge: { position: 'absolute', left: 0, right: 0, height: 34, pointerEvents: 'none' },
  city: { minHeight: 48, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14 },
  check: { width: 14, height: 8, marginTop: -3, borderBottomWidth: 2, borderLeftWidth: 2, transform: [{ rotate: '-45deg' }] },
})
