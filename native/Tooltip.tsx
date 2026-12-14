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
// https://riffui.com/components/tooltip/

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

function usePresence(open: boolean) {
  const reduced = useReducedMotion()
  const [mounted, mount] = React.useState(open)
  const [mix] = React.useState(() => new Animated.Value(open ? 1 : 0))
  React.useEffect(() => {
    if (reduced) {
      mix.setValue(open ? 1 : 0)
      mount(open)
      return
    }
    if (open) mount(true)
    const animation = Animated.timing(mix, {
      toValue: open ? 1 : 0, duration: open ? 185 : 125,
      easing: open ? Easing.out(Easing.cubic) : Easing.in(Easing.quad),
      useNativeDriver: Platform.OS !== 'web',
    })
    animation.start(({ finished }) => { if (!open && finished) mount(false) })
    return () => animation.stop()
  }, [mix, reduced, open])
  return { mounted, mix }
}

export type TooltipProps = Theme & {
  label: string
  hint: string
}

export function Tooltip({ label, hint, ...theme }: TooltipProps) {
  const c = colors(theme)
  const [open, show] = React.useState(false)
  const { mounted, mix } = usePresence(open)
  const keyboard = Platform.OS === 'web' ? {
    onKeyDown: (e: { key: string }) => { if (e.key === 'Escape') show(false) },
  } : {}
  return (
    <View {...keyboard} style={{ width: '100%', maxWidth: 252, gap: 7, alignItems: 'center' }}>
      {mounted && (
        <Animated.View style={[s.pad, { position: 'absolute', bottom: '100%', marginBottom: 8, maxWidth: '100%', backgroundColor: c.ink, borderRadius: c.radius, opacity: mix,
          transform: [{ translateY: mix.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }],
        }]}>
          <Text accessibilityLiveRegion="polite" style={[s.body, { color: c.surface }]}>{hint}</Text>
          <View style={{ position: 'absolute', bottom: -4, alignSelf: 'center', width: 10, height: 10, backgroundColor: c.ink, transform: [{ rotate: '45deg' }] }} />
        </Animated.View>
      )}
      <Pressable role="button" accessibilityLabel={label} accessibilityHint={hint} aria-expanded={open}
        onBlur={() => show(false)} onPress={() => show(!open)}
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.pill, {
          backgroundColor: pressed || hovered ? c.soft : c.surface, borderWidth: 1,
          borderColor: open ? c.ink : c.line, borderRadius: c.radius, outlineColor: c.ink,
        }]}>
        <Text style={[s.label, { color: c.ink, flexShrink: 1 }]}>{label}</Text>
        <View aria-hidden style={[s.center, { width: 19, height: 19, backgroundColor: c.accent, borderRadius: 10 }]}>
          <View style={{ width: 2.5, height: 2.5, borderRadius: 2, backgroundColor: inkOn(c.accent), marginBottom: 2 }} />
          <View style={{ width: 2, height: 7, borderRadius: 1, backgroundColor: inkOn(c.accent) }} />
        </View>
      </Pressable>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  return <Tooltip {...theme} label="Lossless audio" hint="Preserves the original recording and uses more storage." />
}

const s = StyleSheet.create({
  pad: { padding: 15, gap: 12 },
  center: { alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 14, lineHeight: 19, letterSpacing: -0.15, fontWeight: '600' },
  body: { fontSize: 14, lineHeight: 21 },
  pill: { minHeight: 44, paddingHorizontal: 16, paddingVertical: 9, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
})
