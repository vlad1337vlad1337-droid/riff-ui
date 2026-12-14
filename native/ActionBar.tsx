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
// https://riffui.com/components/action-bar/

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

export type ActionBarProps = Theme & {
  count: number
  onClear: () => void
  action: string
  onAction: () => void
}

export function ActionBar({ count, onClear, action, onAction, ...theme }: ActionBarProps) {
  const c = colors(theme)
  const { mix, mounted } = usePresence(count > 0)
  const last = React.useRef({ count, action })
  React.useLayoutEffect(() => { if (count > 0) last.current = { count, action } }, [count, action])
  const displayed = count > 0 ? { count, action } : last.current
  if (!mounted) return null
  return (
    <Animated.View style={[s.row, { width: '100%', maxWidth: 306, padding: 5, gap: 4,
      borderRadius: c.radius, backgroundColor: c.ink, opacity: mix,
      transform: [{ translateY: mix.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }],
    }]}>
      <Pressable role="button" accessibilityLabel="Clear selection" disabled={!count} onPress={onClear} style={s.target}>
        <Text style={{ fontSize: 22, color: c.surface }}>×</Text>
      </Pressable>
      <Text accessibilityLiveRegion="polite" style={[s.small, { color: c.surface, flex: 1 }]}>{displayed.count} selected</Text>
      <Pressable role="button" disabled={!count} onPress={onAction} style={({ pressed }) => [s.pill, {
        paddingHorizontal: 10, borderRadius: c.radius * 0.75, backgroundColor: c.accent, opacity: pressed ? 0.85 : 1,
      }]}>
        <Text style={[s.label, { color: inkOn(c.accent) }]}>{displayed.action}</Text>
      </Pressable>
    </Animated.View>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [selected, select] = React.useState(['Dawn', 'Stone'])
  const [saved, save] = React.useState<string[]>([])
  const allSaved = selected.every(x => saved.includes(x))
  function apply() {
    save(allSaved ? saved.filter(x => !selected.includes(x)) : [...new Set([...saved, ...selected])])
    select([])
  }
  return (
    <View style={{ width: '100%', maxWidth: 290, gap: 9 }}>
      {['Dawn', 'Night', 'Stone'].map(name => (
        <Pressable key={name} role="checkbox" aria-checked={selected.includes(name)}
          onPress={() => select(selected.includes(name) ? selected.filter(x => x !== name) : [...selected, name])}
          style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.item, { backgroundColor: pressed || hovered ? c.soft : c.surface, borderRadius: c.radius, borderWidth: 1, borderColor: selected.includes(name) ? c.accent : c.line }]}>
          <View style={[s.center, { width: 20, height: 20, borderRadius: 10, borderColor: c.muted, borderWidth: 1 }]}>
            {selected.includes(name) && <View style={[s.check, { borderColor: c.ink }]} />}
          </View>
          <Text style={[s.label, { color: c.ink, flex: 1 }]}>{name}</Text>
          {saved.includes(name) && <Text style={[s.small, { color: c.muted }]}>Saved</Text>}
        </Pressable>
      ))}
      <View style={{ minHeight: 54 }}>
        <ActionBar {...theme} count={selected.length} onClear={() => select([])} action={allSaved ? 'Unsave' : 'Save'} onAction={apply} />
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  center: { alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 14, lineHeight: 19, letterSpacing: -0.15, fontWeight: '600' },
  small: { fontSize: 12, lineHeight: 17, fontWeight: '500' },
  target: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
  item: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 10, paddingVertical: 6 },
  pill: { minHeight: 44, paddingHorizontal: 16, paddingVertical: 9, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  check: { width: 7, height: 12, borderRightWidth: 2, borderBottomWidth: 2, marginBottom: 3, transform: [{ rotate: '45deg' }] },
})
