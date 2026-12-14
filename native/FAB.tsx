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

// Category: Actions
// https://riffui.com/components/fab/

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

export type FABProps = Theme & {
  label: string
  onPress?: () => void
  actions?: readonly { label: string; onPress: () => void }[]
}

export function FAB({ label, onPress, actions = [], ...theme }: FABProps) {
  const c = colors(theme)
  const [open, setOpen] = React.useState(false)
  const expanded = open && actions.length > 0
  const { mounted, mix } = usePresence(expanded)
  const keyboard = Platform.OS === 'web' ? {
    onKeyDown: (e: { key: string }) => { if (e.key === 'Escape') setOpen(false) },
  } : {}

  return (
    <View {...keyboard} style={{ alignItems: 'flex-end', gap: 6 }}>
      {mounted && (
        <Animated.View style={{ opacity: mix, gap: 5, alignItems: 'flex-end', transform: [{
          translateY: mix.interpolate({ inputRange: [0, 1], outputRange: [9, 0] }),
        }] }}>
          {actions.map(action => (
            <Pressable
              key={action.label} role="button" onPress={() => { setOpen(false); action.onPress() }}
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.item, {
                borderRadius: c.radius, borderColor: c.line, backgroundColor: pressed || hovered ? c.soft : c.surface,
              }]}
            >
              <Text style={{ color: c.ink, fontSize: 14, fontWeight: '600' }}>{action.label}</Text>
            </Pressable>
          ))}
        </Animated.View>
      )}
      <Pressable
        role="button" accessibilityLabel={expanded ? 'Close actions' : label}
        aria-expanded={actions.length ? expanded : undefined}
        onPress={() => { if (actions.length) setOpen(!open); onPress?.() }}
        style={({ pressed }) => [styles.main, {
          backgroundColor: c.accent, borderRadius: c.radius * 2, opacity: pressed ? 0.85 : 1, outlineColor: c.ink,
        }]}
      >
        <Animated.View style={[styles.icon, { transform: [{
          rotate: mix.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '45deg'] }),
        }] }]}>
          {[0, 90].map(angle => <View key={angle} style={[styles.line, {
            backgroundColor: inkOn(c.accent), transform: [{ rotate: angle + 'deg' }],
          }]} />)}
        </Animated.View>
      </Pressable>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [counts, setCounts] = React.useState([2, 1])
  return (
    <View style={[styles.desk, { backgroundColor: c.surface, borderRadius: c.radius, borderColor: c.line }]}>
      <Text style={{ fontSize: 17, color: c.ink, fontWeight: '600' }}>Today</Text>
      {['Tasks', 'Notes'].map((name, i) => (
        <View key={name} style={styles.row}>
          <View style={[styles.dot, { backgroundColor: i ? c.accent : c.ink }]} />
          <Text style={{ color: c.muted, fontSize: 13 }}>{name}</Text>
          <Text style={{ color: c.ink, fontSize: 13, fontWeight: '600' }}>{counts[i]}</Text>
        </View>
      ))}
      <View style={{ position: 'absolute', bottom: 12, right: 12 }}>
        <FAB {...theme} label="Add item" actions={['New task', 'New note'].map((label, index) => ({
          label, onPress: () => setCounts(values => values.map((n, i) => n + Number(i === index))),
        }))} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  desk: { width: '100%', maxWidth: 264, height: 186, padding: 16, borderWidth: 1, gap: 14 },
  row: { flexDirection: 'row', gap: 7, alignItems: 'center' },
  dot: { width: 6, height: 6, borderRadius: 3 },
  item: { minHeight: 44, paddingHorizontal: 15, justifyContent: 'center', borderWidth: 1 },
  main: { width: 56, height: 56, justifyContent: 'center', alignItems: 'center', elevation: 3 },
  icon: { width: 26, height: 26, justifyContent: 'center', alignItems: 'center' },
  line: { position: 'absolute', width: 22, height: 2.5, borderRadius: 2 },
})
