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
// https://riffui.com/components/drawer/

import * as React from 'react'
import { AccessibilityInfo, Animated, Easing, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type GestureResponderEvent, type PointerEvent, type ViewStyle } from 'react-native'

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

export type DrawerProps = Theme & {
  visible: boolean
  title: string
  onClose: () => void
  children: React.ReactNode
  topInset?: number
}

// Keep drag handling local to the grip so that child controls and scrolling remain independent.
const web = Platform.OS === 'web'
const gripStyle = web ? { touchAction: 'none', userSelect: 'none', cursor: 'grab' } as unknown as ViewStyle : undefined

function useGrip(axis: 'x' | 'y', move: (distance: number) => void, finish: (distance: number) => void) {
  const origin = React.useRef<number | null>(null)
  function end(value: number | null) {
    if (origin.current === null) return
    const distance = value === null ? 0 : value - origin.current
    origin.current = null
    finish(distance)
  }
  if (web) return {
    onPointerDown(e: PointerEvent) {
      const p = e.nativeEvent
      if (!p.isPrimary || p.button !== 0) return
      origin.current = axis === 'x' ? p.clientX : p.clientY
      const host = e.currentTarget as unknown as { setPointerCapture?(id: number): void }
      host.setPointerCapture?.(p.pointerId)
    },
    onPointerMove({ nativeEvent: p }: PointerEvent) {
      if (p.isPrimary && origin.current !== null) move((axis === 'x' ? p.clientX : p.clientY) - origin.current)
    },
    onPointerUp({ nativeEvent: p }: PointerEvent) {
      if (p.isPrimary) end(axis === 'x' ? p.clientX : p.clientY)
    },
    onPointerCancel() { end(null) },
  }
  const point = ({ nativeEvent: e }: GestureResponderEvent) => axis === 'x' ? e.pageX : e.pageY
  return {
    onStartShouldSetResponder: () => true,
    onResponderGrant(e: GestureResponderEvent) { origin.current = point(e) },
    onResponderMove(e: GestureResponderEvent) { if (origin.current !== null) move(point(e) - origin.current) },
    onResponderRelease(e: GestureResponderEvent) { end(point(e)) },
    onResponderTerminate() { end(null) },
  }
}

export function Drawer({ visible, title, onClose, children, topInset = 0, ...theme }: DrawerProps) {
  const c = colors(theme)
  const width = Math.min(344, useWindowDimensions().width * 0.88)
  const { mounted, mix } = usePresence(visible)
  const reduced = useReducedMotion()
  const grip = useGrip('x',
    dx => mix.setValue(1 + Math.max(-1, Math.min(0, dx / width))),
    dx => {
      if (dx < -width * 0.26) { onClose(); return }
      if (reduced) mix.setValue(1)
      else Animated.spring(mix, { toValue: 1, stiffness: 320, damping: 31, mass: 1, useNativeDriver: !web }).start()
    })
  return (
    <Modal visible={mounted} transparent accessibilityLabel={title} onRequestClose={onClose}>
      <View style={{ flex: 1 }}>
        <Animated.View style={[s.backdrop, { opacity: mix }]} />
        <Pressable accessible={false} focusable={false} style={StyleSheet.absoluteFill} onPress={onClose} />
        <Animated.View accessibilityViewIsModal onAccessibilityEscape={onClose}
          style={{ flex: 1, width, backgroundColor: c.surface, borderTopRightRadius: c.radius,
            borderBottomRightRadius: c.radius, paddingTop: topInset + 15, paddingBottom: 15,
            transform: [{ translateX: mix.interpolate({ inputRange: [0, 1], outputRange: [-width, 0] }) }] }}>
          <View style={[s.row, { paddingHorizontal: 10 }]}>
            <View {...grip} style={[s.item, gripStyle, { flex: 1 }]}>
              <View style={[s.dot, { backgroundColor: c.accent }]} />
              <Text role="heading" aria-level={2} style={[s.title, { color: c.ink, flex: 1 }]}>{title}</Text>
            </View>
            <Pressable accessibilityLabel="Close drawer" role="button" style={s.target} onPress={onClose}>
              <Text style={{ fontSize: 24, color: c.ink }}>×</Text>
            </Pressable>
          </View>
          <View style={{ flex: 1, flexDirection: 'row' }}>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 14, gap: 5 }}>{children}</ScrollView>
            <View {...grip} style={[s.center, gripStyle, { width: 32 }]}>
              <View style={[s.bar, { height: 56, backgroundColor: c.muted }]} />
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [visible, show] = React.useState(false)
  const [page, select] = React.useState('Library')
  return (
    <View style={[s.card, s.pad, { backgroundColor: c.surface, borderColor: c.line, borderRadius: c.radius }]}>
      <View style={s.row}>
        <Pressable role="button" accessibilityLabel="Open drawer" style={[s.target, { backgroundColor: c.soft, borderRadius: c.radius }]} onPress={() => show(true)}>
          {[16, 11, 16].map((width, i) => <View key={i} style={{ width, height: 2, marginVertical: 2, backgroundColor: c.ink }} />)}
        </Pressable>
        <Text role="heading" aria-level={2} style={[s.title, { color: c.ink }]}>{page}</Text>
      </View>
      <Text style={[s.body, { color: c.muted }]}>{page === 'Library' ? '42 tracks' : page === 'Playlists' ? '7 collections' : '12 offline tracks'}</Text>
      <Drawer {...theme} visible={visible} title="Music" onClose={() => show(false)}>
        {['Library', 'Playlists', 'Downloads'].map(label => (
          <Pressable key={label} role="button" aria-pressed={page === label} onPress={() => { select(label); show(false) }}
            style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.item, { borderRadius: c.radius, backgroundColor: pressed || hovered || page === label ? c.soft : c.surface }]}>
            <Text style={[s.label, { color: c.ink, flex: 1 }]}>{label}</Text>
            {page === label && <View style={[s.dot, { backgroundColor: c.accent }]} />}
          </Pressable>
        ))}
      </Drawer>
    </View>
  )
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 306, borderWidth: 1, overflow: 'hidden' },
  pad: { padding: 15, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  center: { alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, lineHeight: 22, letterSpacing: -0.5, fontWeight: '700' },
  label: { fontSize: 14, lineHeight: 19, letterSpacing: -0.15, fontWeight: '600' },
  body: { fontSize: 14, lineHeight: 21 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  bar: { width: 4, borderRadius: 3 },
  target: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
  item: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 10, paddingVertical: 6 },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.42)' },
})
