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
// https://riffui.com/components/sheet/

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
      useNativeDriver: false, // Height and translation share one animated view.
    })
    animation.start(({ finished }) => { if (!open && finished) mount(false) })
    return () => animation.stop()
  }, [mix, reduced, open])
  return { mounted, mix }
}

export type SheetProps = Theme & {
  visible: boolean
  title: string
  onClose: () => void
  children: React.ReactNode
  compactHeight?: number
  bottomInset?: number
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


function Trigger({ label, press, theme }: { label: string; press: () => void; theme: Theme }) {
  const c = colors(theme)
  return (
    <Pressable role="button" onPress={press} style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.pill, {
      backgroundColor: pressed || hovered ? c.soft : c.surface, borderRadius: c.radius, borderColor: c.line, borderWidth: 1,
    }]}>
      <View style={[s.dot, { backgroundColor: c.accent }]} />
      <Text style={[s.label, { color: c.ink }]}>{label}</Text>
      <View style={[s.chevron, { borderColor: c.muted }]} />
    </Pressable>
  )
}

export function Sheet({ visible, title, children, onClose, compactHeight = 298, bottomInset = 0, ...theme }: SheetProps) {
  const c = colors(theme)
  const high = Math.round(useWindowDimensions().height * 0.87)
  const low = Math.min(high * 0.74, Math.max(168, compactHeight))
  const [expanded, setExpanded] = React.useState(false)
  const [height] = React.useState(() => new Animated.Value(low))
  const reduced = useReducedMotion()
  const { mounted, mix } = usePresence(visible)
  React.useEffect(() => () => height.stopAnimation(), [height])
  const base = expanded ? high : low
  React.useEffect(() => {
    setExpanded(false)
    height.setValue(low)
  }, [mounted, high, low, height])
  function snap(next: boolean) {
    const target = next ? high : low
    setExpanded(next)
    if (reduced) height.setValue(target)
    else {
      Animated.spring(height, {
        toValue: target, stiffness: 315, damping: 32, mass: 0.88, useNativeDriver: false,
      }).start()
    }
  }
  const grip = useGrip('y',
    dy => height.setValue(Math.min(high, Math.max(92, base - dy))),
    dy => {
      if (base - dy < low * 0.62) { onClose(); return }
      snap(Math.abs(dy) < 38 ? expanded : dy < 0)
    })
  return (
    <Modal visible={mounted} transparent accessibilityLabel={title} onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Animated.View style={[s.backdrop, { opacity: mix }]} />
        <Pressable accessible={false} focusable={false} style={StyleSheet.absoluteFill} onPress={onClose} />
        <Animated.View accessibilityViewIsModal onAccessibilityEscape={onClose} style={{
          height, paddingBottom: bottomInset, backgroundColor: c.surface,
          borderTopLeftRadius: c.radius, borderTopRightRadius: c.radius,
          transform: [{ translateY: mix.interpolate({ inputRange: [0, 1], outputRange: [high, 0] }) }],
        }}>
          <View {...grip} style={[s.center, gripStyle, { height: 36 }]}>
            <View style={{ width: 52, height: 5, borderRadius: 3, backgroundColor: c.accent }} />
          </View>
          <View style={[s.row, { paddingHorizontal: 16 }]}>
            <Text role="heading" aria-level={2} style={[s.title, { flex: 1, color: c.ink }]}>{title}</Text>
            <Pressable role="button" aria-expanded={expanded} accessibilityLabel={expanded ? 'Collapse sheet' : 'Expand sheet'}
              style={s.target} onPress={() => snap(!expanded)}>
              <View style={[s.chevron, { borderColor: c.ink, transform: [{ rotate: expanded ? '45deg' : '225deg' }] }]} />
            </Pressable>
            <Pressable role="button" accessibilityLabel="Close sheet" style={s.target} onPress={onClose}>
              <Text style={{ fontSize: 24, color: c.ink }}>×</Text>
            </Pressable>
          </View>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, gap: 7 }}>{children}</ScrollView>
        </Animated.View>
      </View>
    </Modal>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [open, show] = React.useState(false)
  const [track, select] = React.useState('Sunset')
  return (
    <View style={[s.center, { gap: 12 }]}>
      <Text style={[s.title, { color: c.ink }]}>{track}</Text>
      <Trigger label="Track queue" theme={theme} press={() => show(true)} />
      <Sheet {...theme} title="Track queue" visible={open} onClose={() => show(false)}>
        {['Sunset', 'Alpine', 'Headlights', 'No signal', 'Rainfall', 'Blue dome', 'Metro', 'Mosaic'].map((name, i) => (
          <Pressable role="button" key={name} onPress={() => { select(name); show(false) }}
            style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.item, { borderRadius: c.radius, backgroundColor: pressed || hovered || track === name ? c.soft : c.surface }]}>
            <Text style={[s.small, { color: c.muted }]}>0{i + 1}</Text>
            <Text style={[s.label, { color: c.ink, flex: 1 }]}>{name}</Text>
            {track === name && <View style={[s.dot, { backgroundColor: c.accent }]} />}
          </Pressable>
        ))}
      </Sheet>
    </View>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  center: { alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, lineHeight: 22, letterSpacing: -0.5, fontWeight: '700' },
  label: { fontSize: 14, lineHeight: 19, letterSpacing: -0.15, fontWeight: '600' },
  small: { fontSize: 12, lineHeight: 17, fontWeight: '500' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  target: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
  item: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 10, paddingVertical: 6 },
  pill: { minHeight: 44, paddingHorizontal: 16, paddingVertical: 9, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  chevron: { width: 8, height: 8, borderRightWidth: 2, borderBottomWidth: 2, transform: [{ rotate: '-45deg' }] },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.42)' },
})
