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

// Category: Navigation
// https://riffui.com/components/sidebar/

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

export type SidebarProps = Theme & {
  items: readonly { label: string; icon: string; count?: number }[]
  value: string
  onChange: (value: string) => void
}

export function Sidebar({ items, value, onChange, ...theme }: SidebarProps) {
  const c = colors(theme)
  const [compact, collapse] = React.useState(false)
  const progress = useTween(compact ? 1 : 0, 180, true)
  return (
    <Animated.View style={{
      width: progress.interpolate({ inputRange: [0, 1], outputRange: [206, 62] }), maxWidth: '100%',
      borderColor: c.line, borderWidth: 1, borderRadius: c.radius, overflow: 'hidden', backgroundColor: c.surface, padding: 8,
    }}>
      <Pressable role="button" aria-expanded={!compact} accessibilityLabel={compact ? 'Expand sidebar' : 'Collapse sidebar · Folders'}
        onPress={() => collapse(!compact)} style={[s.item, { paddingHorizontal: 13, gap: 12, borderRadius: c.radius * 0.7, outlineColor: c.ink, outlineOffset: -2 }]}>
        <View style={{ gap: 4 }}>
          {[16, 11, 16].map((width, i) => <View key={i} style={{ width, height: 2, borderRadius: 1, backgroundColor: c.ink }} />)}
        </View>
        {!compact && <Text numberOfLines={1} style={[s.small, { color: c.muted }]}>Folders</Text>}
      </Pressable>
      {items.map(({ label, icon, count }) => {
        const active = label === value
        return (
          <Pressable role="button" key={label} aria-pressed={active} onPress={() => onChange(label)}
            accessibilityLabel={compact ? label + (count != null ? ', ' + count : '') : undefined}
            style={({ pressed }) => [s.item, {
              borderRadius: c.radius * 0.7, backgroundColor: active || pressed ? c.soft : 'transparent',
            }]}>
            <Text aria-hidden style={{ fontSize: 19, textAlign: 'center', width: 22, color: c.ink }}>{icon}</Text>
            {active && <View style={{ position: 'absolute', left: 0, width: 3, height: 16, borderRadius: 2, backgroundColor: c.accent }} />}
            {!compact && <>
              <Text numberOfLines={1} style={[s.label, { color: c.ink, flex: 1 }]}>{label}</Text>
              {count != null && <Text style={[s.small, { color: c.muted }]}>{count}</Text>}
            </>}
          </Pressable>
        )
      })}
    </Animated.View>
  )
}

export function Example(theme: Theme = {}) {
  const [value, select] = React.useState('Inbox')
  return (
    <View style={{ width: '100%', maxWidth: 206 }}>
      <Sidebar {...theme} value={value} onChange={select} items={[
        { label: 'Inbox', icon: '✉', count: 8 },
        { label: 'Starred', icon: '☆', count: 3 },
        { label: 'Sent', icon: '↗' },
        { label: 'Archive', icon: '▤' },
      ]} />
    </View>
  )
}

const s = StyleSheet.create({
  label: { fontSize: 14, lineHeight: 19, letterSpacing: -0.15, fontWeight: '600' },
  small: { fontSize: 12, lineHeight: 17, fontWeight: '500' },
  item: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 10, paddingVertical: 6 },
})
