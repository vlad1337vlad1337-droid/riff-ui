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
// https://riffui.com/components/navbar/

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

export type NavbarProps = Theme & {
  items: readonly { label: string; icon: string }[]
  value: string
  onChange: (label: string) => void
}

function Icon({ symbol, color }: { symbol: string; color: string }) {
  // Consistent 20-point icons for the demo. Other strings use the system font.
  if (symbol === '⌂') return (
    <View style={[s.center, { width: 20, height: 20 }]}>
      <View style={{ width: 13, height: 13, borderTopWidth: 2, borderLeftWidth: 2, borderColor: color,
        position: 'absolute', top: 4, transform: [{ rotate: '45deg' }] }} />
      <View style={{ width: 14, height: 10, borderWidth: 2, borderTopWidth: 0, borderColor: color, marginTop: 7, borderRadius: 2 }} />
    </View>
  )
  if (symbol === '◎') return (
    <View style={[s.center, { width: 20, height: 20 }]}>
      <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: color }} />
      <View style={{ position: 'absolute', width: 7, height: 7, borderRadius: 4, backgroundColor: color }} />
    </View>
  )
  if (symbol === '▤') return (
    <View style={[s.center, { width: 20, height: 20, gap: 3 }]}>
      {[0, 1, 2].map(n => <View key={n} style={[s.row, { gap: 3 }]}>
        <View style={{ width: 3, height: 3, borderRadius: 2, backgroundColor: color }} />
        <View style={{ width: 11, height: 2, borderRadius: 1, backgroundColor: color }} />
      </View>)}
    </View>
  )
  return <Text style={{ color, fontSize: 18, lineHeight: 20 }}>{symbol}</Text>
}

function Destination({ label, icon, active, select, c }: {
  label: string; icon: string; active: boolean; select: () => void; c: ReturnType<typeof colors>
}) {
  const [hovered, hover] = React.useState(false)
  const [pressed, press] = React.useState(false)
  const highlight = useTween(pressed ? 1 : hovered ? 0.62 : 0, 150)
  const color = active || hovered ? c.ink : c.muted
  return (
    <Pressable role="button" aria-pressed={active} accessibilityLabel={label} onPress={select}
      onHoverIn={() => hover(true)} onHoverOut={() => hover(false)}
      onPressIn={() => press(true)} onPressOut={() => press(false)}
      style={[s.target, { flex: 1, gap: 4, paddingVertical: 9, outlineColor: c.ink, outlineOffset: -3, borderRadius: c.radius }]}>
      <Animated.View style={[StyleSheet.absoluteFill, {
        backgroundColor: c.muted, opacity: Animated.multiply(highlight, 0.18), borderRadius: c.radius * 0.8,
      }]} />
      <Animated.View aria-hidden style={{ transform: [{ scale: highlight.interpolate({
        inputRange: [0, 0.62, 1], outputRange: [1, 1.08, 0.95],
      }) }] }}>
        <Icon symbol={icon} color={color} />
      </Animated.View>
      <Text numberOfLines={1} style={[s.small, { fontWeight: active ? '700' : '500', color }]}>{label}</Text>
    </Pressable>
  )
}

export function Navbar({ items, value, onChange, ...theme }: NavbarProps) {
  const c = colors(theme)
  const [width, measure] = React.useState(0)
  const slot = width / Math.max(1, items.length)
  const index = items.findIndex(x => x.label === value)
  const position = useTween(Math.max(index, 0), 230)
  return (
    <View style={[s.card, { padding: 5, borderRadius: c.radius, borderColor: c.line, backgroundColor: c.surface }]}>
      <View onLayout={e => measure(e.nativeEvent.layout.width)} style={{ flexDirection: 'row' }}>
        {index >= 0 && slot > 0 && <Animated.View style={{
          position: 'absolute', top: 0, bottom: 0, width: slot, borderRadius: c.radius * 0.8,
          backgroundColor: c.soft, transform: [{ translateX: Animated.multiply(position, slot) }],
        }}>
          <View style={{ alignSelf: 'center', width: 19, height: 3, borderRadius: 2, backgroundColor: c.accent }} />
        </Animated.View>}
        {items.map(({ label, icon }) => (
          <Destination key={label} label={label} icon={icon} active={value === label} c={c} select={() => onChange(label)} />
        ))}
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [screen, navigate] = React.useState('Home')
  const items = [{ label: 'Home', icon: '⌂' }, { label: 'Radio', icon: '◎' }, { label: 'Saved', icon: '▤' }]
  const tab = useTween(items.findIndex(x => x.label === screen), 245)
  return (
    <View style={{ width: '100%', maxWidth: 284, gap: 14 }}>
      <View style={[s.center, { height: 110, gap: 7 }]}>
        <View aria-hidden style={[s.row, { gap: 3, height: 44 }]}>
          {Array.from({ length: 19 }, (_, i) => <Animated.View key={i} style={[s.bar, {
            height: 40, backgroundColor: i % 4 === 3 ? c.ink : c.accent,
            transform: [{ scaleY: tab.interpolate({
              inputRange: [0, 1, 2], outputRange: [0.5, 1, 0.2].map(f => 0.15 + 0.85 * Math.abs(Math.sin(i * f))),
            }) }],
          }]} />)}
        </View>
        <Text accessibilityLiveRegion="polite" style={[s.title, { color: c.ink }]}>
          {screen === 'Home' ? 'Daily mix' : screen === 'Saved' ? 'Your favorites' : 'On air'}
        </Text>
        <Text style={[s.small, { color: c.muted }]}>
          {screen === 'Home' ? 'Made for you' : screen === 'Saved' ? '12 saved tracks' : 'Studio radio · Live'}
        </Text>
      </View>
      <Navbar {...theme} value={screen} onChange={navigate} items={items} />
    </View>
  )
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 306, borderWidth: 1, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  center: { alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, lineHeight: 22, letterSpacing: -0.5, fontWeight: '700' },
  small: { fontSize: 12, lineHeight: 17, fontWeight: '500' },
  bar: { width: 4, borderRadius: 3 },
  target: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
})
