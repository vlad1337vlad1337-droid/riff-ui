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
// https://riffui.com/components/bottom-sheet/

import * as React from 'react'
import { AccessibilityInfo, Animated, Easing, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, type GestureResponderEvent, type PointerEvent, type ViewStyle } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

// Opt in only after checking the platform preference. Safe for server rendering.
function useMotionAllowed() {
  const [allowed, setAllowed] = React.useState(false)
  React.useEffect(() => {
    if (Platform.OS === 'web') {
      type Media = {
        matches: boolean
        addEventListener(event: 'change', handler: () => void): void
        removeEventListener(event: 'change', handler: () => void): void
      }
      const browser = globalThis as { matchMedia?: (query: string) => Media }
      const media = browser.matchMedia?.('(prefers-reduced-motion: reduce)')
      if (!media) return
      const update = () => setAllowed(!media.matches)
      update()
      media.addEventListener('change', update)
      return () => media.removeEventListener('change', update)
    }
    let live = true
    const update = (reduced: boolean) => { if (live) setAllowed(!reduced) }
    AccessibilityInfo.isReduceMotionEnabled().then(update, () => update(true))
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', update)
    return () => { live = false; sub.remove() }
  }, [])
  return allowed
}

function usePresence(visible: boolean) {
  const allowed = useMotionAllowed()
  const [mounted, setMounted] = React.useState(visible)
  const [progress] = React.useState(() => new Animated.Value(visible ? 1 : 0))
  React.useEffect(() => {
    if (!allowed) {
      progress.setValue(visible ? 1 : 0)
      setMounted(visible)
      return
    }
    if (visible) setMounted(true)
    const animation = Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: visible ? 275 : 170,
      easing: visible ? Easing.out(Easing.cubic) : Easing.in(Easing.quad),
      useNativeDriver: Platform.OS !== 'web',
    })
    animation.start(({ finished }) => { if (finished && !visible) setMounted(false) })
    return () => animation.stop()
  }, [visible, allowed, progress])
  return { mounted, progress, allowed }
}

const web = Platform.OS === 'web'

// Claim a drag only after the pointer has moved down. Until then, child
// controls keep their taps and the body can scroll normally.
function useDismissDrag(
  height: number, progress: Animated.Value, allowed: boolean,
  visible: boolean, onClose: () => void,
) {
  const offset = React.useRef(0)
  const [atTop, setAtTop] = React.useState(true)
  const drag = React.useRef({ x: 0, y: 0, active: false, moved: false })
  React.useEffect(() => {
    if (!visible) drag.current.active = false
  }, [visible])

  function begin(x: number, y: number, header: boolean) {
    drag.current = { x, y, active: visible && (header || offset.current <= 0), moved: false }
  }
  function claim(x: number, y: number) {
    const d = drag.current
    if (!d.active) return false
    const dy = y - d.y
    if (dy < -6 || Math.abs(x - d.x) > Math.max(8, dy)) d.active = false
    return d.active && dy > 6
  }
  function move(y: number) {
    const d = drag.current
    if (!d.active) return
    if (!d.moved) progress.stopAnimation()
    d.moved = true
    progress.setValue(1 - Math.min(1, Math.max(0, y - d.y) / Math.max(1, height)))
  }
  function finish(y: number, cancel = false) {
    const d = drag.current
    if (!d.active) return
    d.active = false
    if (!d.moved) return
    if (!cancel && y - d.y >= Math.min(110, height * 0.32)) {
      onClose()
      return
    }
    if (!allowed) progress.setValue(1)
    else Animated.spring(progress, {
      toValue: 1, stiffness: 330, damping: 27, mass: 0.83,
      overshootClamping: true, useNativeDriver: !web,
    }).start()
  }

  function handlers(header: boolean) {
    if (web) return {
      onPointerDown(event: PointerEvent) {
        const e = event.nativeEvent
        if (!e.isPrimary || e.button !== 0) return
        begin(e.clientX, e.clientY, header)
        // Keep normal clicks on their original target until panning starts.
        const target = event.target as unknown as { setPointerCapture?: (id: number) => void }
        target.setPointerCapture?.(e.pointerId)
      },
      onPointerMove(event: PointerEvent) {
        const e = event.nativeEvent
        if (!e.isPrimary || !drag.current.active) return
        if (!drag.current.moved) {
          if (!claim(e.clientX, e.clientY)) return
          const host = event.currentTarget as unknown as { setPointerCapture?: (id: number) => void }
          host.setPointerCapture?.(e.pointerId)
        }
        move(e.clientY)
      },
      onPointerUp({ nativeEvent: e }: PointerEvent) { if (e.isPrimary) finish(e.clientY) },
      onPointerCancel() { finish(0, true) },
    }
    return {
      onStartShouldSetResponderCapture({ nativeEvent: e }: GestureResponderEvent) {
        begin(e.pageX, e.pageY, header)
        return false
      },
      onMoveShouldSetResponderCapture({ nativeEvent: e }: GestureResponderEvent) {
        return claim(e.pageX, e.pageY)
      },
      onResponderGrant({ nativeEvent: e }: GestureResponderEvent) { move(e.pageY) },
      onResponderMove({ nativeEvent: e }: GestureResponderEvent) { move(e.pageY) },
      onResponderRelease({ nativeEvent: e }: GestureResponderEvent) { finish(e.pageY) },
      onResponderTerminate() { finish(0, true) },
      onResponderTerminationRequest: () => false,
    }
  }

  function onScroll(y: number) {
    offset.current = y
    setAtTop(y <= 0)
  }
  const headerStyle = web ? { touchAction: 'none', userSelect: 'none', cursor: 'grab' } as unknown as ViewStyle : undefined
  const bodyStyle = web ? { touchAction: atTop ? 'pan-x pan-down' : 'pan-y', userSelect: 'none' } as ViewStyle : undefined
  return { header: handlers(true), body: handlers(false), headerStyle, bodyStyle, onScroll }
}

// Preserve the hue of thin indicators when the accent approaches the surface.
function indicatorColor(hex: string, darkSurface: boolean) {
  if (!/^#[a-f\d]{6}$/i.test(hex)) return hex
  const channels = [1, 3, 5].map(i => {
    const n = parseInt(hex.slice(i, i + 2), 16) / 255
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
  })
  const level = channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
  const target = darkSurface ? Math.max(level, 0.26) : Math.min(level, 0.21)
  if (target === level) return hex
  const end = darkSurface ? 1 : 0
  return '#' + channels.map(n => {
    const linear = n + (end - n) * (target - level) / (end - level)
    const srgb = linear <= 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055
    return Math.round(255 * srgb).toString(16).padStart(2, '0')
  }).join('')
}

export type BottomSheetProps = Theme & {
  visible: boolean
  title: string
  children: React.ReactNode
  onClose: () => void
  bottomInset?: number
}

export function BottomSheet({
  visible, title, children, onClose, bottomInset = 0,
  dark = false, accent = '#ff5425', radius = 14,
}: BottomSheetProps) {
  const { mounted, progress, allowed } = usePresence(visible)
  const [height, setHeight] = React.useState(320)
  const drag = useDismissDrag(height, progress, allowed, visible, onClose)
  const ink = dark ? '#fafafa' : '#171717'

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      accessibilityLabel={title}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Animated.View style={[StyleSheet.absoluteFill, {
          backgroundColor: 'rgba(0,0,0,0.42)', opacity: progress,
        }]} />
        <Pressable
          accessible={false}
          focusable={false}
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <Animated.View
          onLayout={event => setHeight(event.nativeEvent.layout.height)}
          accessibilityViewIsModal
          onAccessibilityEscape={onClose}
          style={[styles.sheet, {
            backgroundColor: dark ? '#202020' : '#fff',
            borderTopLeftRadius: radius, borderTopRightRadius: radius,
            paddingBottom: 20 + bottomInset,
            transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) }],
          }]}
        >
          <View {...drag.header} style={[styles.grip, drag.headerStyle]}>
            <View style={[styles.marker, { backgroundColor: indicatorColor(accent, dark) }]} />
            <View style={styles.header}>
              <Text role="heading" aria-level={2} style={[styles.title, { color: ink }]}>{title}</Text>
              <Pressable
                role="button"
                accessibilityLabel="Close sheet"
                onPress={onClose}
                style={({ pressed }) => [styles.close, { opacity: pressed ? 0.6 : 1 }]}
              >
                <View style={[styles.line, { backgroundColor: ink, transform: [{ rotate: '45deg' }] }]} />
                <View style={[styles.line, { backgroundColor: ink, transform: [{ rotate: '-45deg' }] }]} />
              </Pressable>
            </View>
          </View>
          <View {...drag.body} style={{ flexShrink: 1 }}>
            <ScrollView
              style={drag.bodyStyle}
              bounces={false}
              scrollEventThrottle={16}
              onScroll={event => drag.onScroll(event.nativeEvent.contentOffset.y)}
              keyboardShouldPersistTaps="handled"
            >
              {children}
            </ScrollView>
          </View>
        </Animated.View>
      </View>
    </Modal>
  )
}

export function Example({ dark = false, accent = '#ff5425', radius = 14 }: Theme = {}) {
  const [visible, setVisible] = React.useState(false)
  const [sort, setSort] = React.useState('Newest')
  const ink = dark ? '#fafafa' : '#171717'
  const surface = dark ? '#202020' : '#fff'
  const signal = indicatorColor(accent, dark)

  return (
    <>
      <Pressable
        role="button"
        accessibilityLabel={'Sort by ' + sort}
        aria-expanded={visible}
        onPress={() => setVisible(true)}
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.trigger, {
          backgroundColor: surface, borderColor: hovered ? ink : dark ? '#393939' : '#e8e8e8',
          borderRadius: radius, opacity: pressed ? 0.65 : 1,
        }]}
      >
        <View style={styles.sortIcon}>
          {[16, 11, 6].map(width => (
            <View key={width} style={{ width, height: 2, borderRadius: 1, backgroundColor: signal }} />
          ))}
        </View>
        <Text style={{ color: ink, fontWeight: '600', fontSize: 16 }}>{sort}</Text>
        <View style={[styles.chevron, { borderColor: ink }]} />
      </Pressable>
      <BottomSheet
        title="Sort by"
        dark={dark}
        accent={accent}
        radius={radius}
        visible={visible}
        onClose={() => setVisible(false)}
      >
        <View role="radiogroup" accessibilityLabel="Sort by">
          {['Newest', 'Most popular', 'Oldest'].map(option => (
            <Pressable
              key={option}
              role="radio"
              accessibilityLabel={option}
              aria-checked={sort === option}
              onPress={() => {
                setSort(option)
                setVisible(false)
              }}
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.option, {
                opacity: pressed ? 0.8 : 1, borderRadius: radius * 0.7,
                backgroundColor: hovered ? (dark ? '#343437' : '#f5f5f7') : 'transparent',
                paddingHorizontal: 10, outlineOffset: -3, outlineColor: ink,
              }]}
            >
              <Text style={{ color: ink, fontSize: 16 }}>{option}</Text>
              <View style={[styles.ring, { borderColor: sort === option ? signal : dark ? '#a0a0a8' : '#818185' }]}>
                {sort === option && <View style={[styles.dot, { backgroundColor: signal }]} />}
              </View>
            </Pressable>
          ))}
        </View>
      </BottomSheet>
    </>
  )
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { width: '100%', maxWidth: 560, maxHeight: '85%', paddingHorizontal: 20 },
  grip: { marginHorizontal: -20, paddingHorizontal: 20, paddingTop: 10 },
  marker: { width: 42, height: 5, alignSelf: 'center', borderRadius: 2, marginBottom: 8 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  title: { flex: 1, fontSize: 21, fontWeight: '700', letterSpacing: -0.5 },
  close: { width: 48, height: 48, marginRight: -12, justifyContent: 'center', alignItems: 'center' },
  line: { position: 'absolute', width: 18, height: 2, borderRadius: 1 },
  trigger: {
    minHeight: 50, flexDirection: 'row', gap: 12, paddingHorizontal: 19, paddingVertical: 12,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1,
  },
  sortIcon: { alignItems: 'center', gap: 3 },
  chevron: { width: 8, height: 8, borderRightWidth: 2, borderBottomWidth: 2, marginTop: -4, transform: [{ rotate: '45deg' }] },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 54 },
  ring: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, justifyContent: 'center', alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5 },
})
