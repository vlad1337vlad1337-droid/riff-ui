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
// https://riffui.com/components/reasoning/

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
      useNativeDriver: false,
    })
    animation.start(({ finished }) => { if (!open && finished) mount(false) })
    return () => animation.stop()
  }, [mix, reduced, open])
  return { mounted, mix }
}

export type ReasoningProps = Theme & {
  summary: string
  children: React.ReactNode
  defaultExpanded?: boolean
}

export function Reasoning({ summary, children, defaultExpanded = false, ...theme }: ReasoningProps) {
  const c = colors(theme)
  const [open, show] = React.useState(defaultExpanded)
  const { mounted, mix } = usePresence(open)
  const [height, measure] = React.useState(0)
  return (
    <View style={[styles.card, { borderRadius: c.radius, backgroundColor: c.surface, borderColor: c.line }]}>
      <Pressable
        role="button" accessibilityLabel={summary} aria-expanded={open} onPress={() => show(!open)}
        style={({ pressed }) => [styles.toggle, { opacity: pressed ? 0.72 : 1, outlineColor: c.ink, outlineOffset: -4 }]}
      >
        <View aria-hidden style={styles.icon}>
          {[14, 18, 10].map(width => <View key={width} style={{ width, height: 2.5, borderRadius: 2, backgroundColor: c.accent }} />)}
        </View>
        <Text style={[styles.label, { color: c.ink }]}>{summary}</Text>
        <Animated.View style={[styles.arrow, { borderColor: c.ink,
          transform: [{ rotate: mix.interpolate({ inputRange: [0, 1], outputRange: ['45deg', '-135deg'] }) }],
        }]} />
      </Pressable>
      {mounted && (
        <Animated.View aria-hidden={!open} pointerEvents={open ? 'auto' : 'none'} style={{
          height: height ? mix.interpolate({ inputRange: [0, 1], outputRange: [0, height] }) : open && defaultExpanded ? undefined : 0,
          opacity: mix, overflow: 'hidden',
        }}>
          <View onLayout={e => measure(Math.ceil(e.nativeEvent.layout.height))} style={[styles.body, { borderColor: c.line, flexShrink: 0 }]}>
            {children}
          </View>
        </Animated.View>
      )}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  return (
    <Reasoning {...theme} summary="Cleaned 3 files" defaultExpanded>
      <Text style={{ color: c.muted, fontSize: 14, lineHeight: 21 }}>
        Removed 8 duplicate rows and standardized all dates. The original files are unchanged.
      </Text>
    </Reasoning>
  )
}

const styles = StyleSheet.create({
  card: { width: '100%', maxWidth: 286, borderWidth: 1, overflow: 'hidden' },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15, minHeight: 54 },
  icon: { width: 18, gap: 3 },
  label: { flex: 1, fontSize: 15, fontWeight: '600', letterSpacing: -0.25 },
  arrow: { width: 8, height: 8, marginRight: 4, borderRightWidth: 1.8, borderBottomWidth: 1.8 },
  body: { padding: 15, borderTopWidth: 1 },
})
