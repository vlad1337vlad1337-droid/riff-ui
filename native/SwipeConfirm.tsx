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
// https://riffui.com/components/swipe-confirm/

import { useEffect, useRef, useState } from 'react'
import {
  AccessibilityInfo, Animated, Platform, Pressable, StyleSheet, Text, View,
  type GestureResponderEvent, type PointerEvent, type ViewStyle,
} from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

// Access the platform preference after mount so SSR and the first render match.
function useReducedMotion() {
  const [reduced, setReduced] = useState(true)
  useEffect(() => {
    if (Platform.OS === 'web') {
      type Media = {
        matches: boolean
        addEventListener?: (name: string, fn: () => void) => void
        removeEventListener?: (name: string, fn: () => void) => void
      }
      const media = (globalThis as { matchMedia?: (query: string) => Media }).matchMedia?.('(prefers-reduced-motion: reduce)')
      if (!media) return
      const update = () => setReduced(media.matches)
      update()
      media.addEventListener?.('change', update)
      return () => media.removeEventListener?.('change', update)
    }
    let active = true
    const handle = (value: boolean) => { if (active) setReduced(value) }
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', handle)
    AccessibilityInfo.isReduceMotionEnabled().then(handle, () => handle(true))
    return () => { active = false; sub.remove() }
  }, [])
  return reduced
}

function inkOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? '#000' : '#fff'
}

export type SwipeConfirmProps = Theme & {
  confirmed: boolean
  onConfirm: () => void
  onReset?: () => void
  label?: string
  successLabel?: string
  disabled?: boolean
}

const web = Platform.OS === 'web'
const webStyle = web ? { touchAction: 'pan-y', userSelect: 'none' } as ViewStyle : undefined
const threshold = 0.82
const clamp = (n: number) => Math.min(1, Math.max(0, n))

export function SwipeConfirm({
  confirmed, onConfirm, onReset, disabled = false, label = 'Slide to confirm',
  successLabel = 'Confirmed', dark = false, accent = '#ff5425', radius = 14,
}: SwipeConfirmProps) {
  const reduced = useReducedMotion()
  const [width, setWidth] = useState(0)
  const [slide] = useState(() => new Animated.Value(confirmed ? 1 : 0))
  const drag = useRef({ x: 0, y: 0, distance: 1, moved: false, active: false })
  const locked = disabled || (confirmed && !onReset)
  const travel = Math.max(0, width - 60)
  const ink = inkOn(accent)
  const corners = Math.min(30, radius * 2.2)
  const compact = width < 255

  function settle(target: number) {
    if (reduced) return slide.setValue(target)
    Animated.spring(slide, {
      toValue: target, stiffness: 345, damping: 27, mass: 0.78,
      overshootClamping: true, useNativeDriver: !web,
    }).start()
  }

  useEffect(() => {
    drag.current.active = false
    settle(confirmed ? 1 : 0)
    return () => slide.stopAnimation()
  }, [confirmed, reduced, disabled])

  function begin(x: number, y: number, localX: number) {
    drag.current = {
      x, y, active: !locked && !confirmed, moved: false,
      distance: Math.max(58, Math.min(travel, width - localX - 30)),
    }
  }

  function move(x: number, y: number) {
    const d = drag.current
    if (!d.active) return
    const dx = x - d.x
    if (!d.moved && Math.abs(dx) < 6 && Math.abs(y - d.y) < 6) return
    d.moved = true
    slide.setValue(clamp(dx / d.distance))
  }

  function end(x: number, cancelled = false) {
    const d = drag.current
    if (!d.active) return
    d.active = false
    if (cancelled) d.moved = true
    if (!d.moved) return
    if (!cancelled && (x - d.x) / d.distance >= threshold && !locked) onConfirm()
    else settle(0)
  }

  function activate(event: GestureResponderEvent) {
    // A browser may dispatch click after dragging. Keep keyboard activation available.
    const detail = (event.nativeEvent as { detail?: number }).detail
    if (locked || (drag.current.moved && detail !== 0)) return
    if (confirmed) onReset?.()
    else onConfirm()
  }

  const pointer = web ? {
    onPointerDown(e: PointerEvent) {
      const { clientX, clientY, offsetX, pointerId, button, isPrimary } = e.nativeEvent
      if (button !== 0 || !isPrimary) return
      const surface = e.currentTarget as unknown as { setPointerCapture?: (id: number) => void }
      surface.setPointerCapture?.(pointerId)
      begin(clientX, clientY, offsetX)
    },
    onPointerMove({ nativeEvent: e }: PointerEvent) { if (e.isPrimary) move(e.clientX, e.clientY) },
    onPointerUp({ nativeEvent: e }: PointerEvent) { if (e.isPrimary) end(e.clientX) },
    onPointerCancel() { end(0, true) },
  } : {}

  // Let a native scroll view retain vertical gestures and take only horizontal pans.
  const pan = web ? {} : {
    onStartShouldSetResponderCapture({ nativeEvent: e }: GestureResponderEvent) {
      begin(e.pageX, e.pageY, e.locationX)
      return false
    },
    onMoveShouldSetResponderCapture({ nativeEvent: e }: GestureResponderEvent) {
      const d = drag.current
      return d.active && Math.abs(e.pageX - d.x) > Math.max(6, Math.abs(e.pageY - d.y))
    },
    onResponderGrant({ nativeEvent: e }: GestureResponderEvent) { move(e.pageX, e.pageY) },
    onResponderMove({ nativeEvent: e }: GestureResponderEvent) { move(e.pageX, e.pageY) },
    onResponderRelease({ nativeEvent: e }: GestureResponderEvent) { end(e.pageX) },
    onResponderTerminate() { end(0, true) },
  }

  const fade = (start: number, finish: number) => slide.interpolate({
    inputRange: [start, finish], outputRange: [0, 1], extrapolate: 'clamp',
  })
  const hint = Animated.subtract(1, fade(0, 0.45))
  const check = fade(0.75, 0.98)
  const translateX = Animated.multiply(slide, travel)
  const tint = slide.interpolate({
    inputRange: [0, 0.14, 0.64, 0.97], outputRange: [0, 0.2, 0.26, 1], extrapolate: 'clamp',
  })
  const dots = slide.interpolate({
    inputRange: [0.2, 0.42, 0.68, 0.86], outputRange: [0, 0.45, 0.45, 0], extrapolate: 'clamp',
  })

  return (
    <View {...pan} style={styles.wrapper}>
      <Pressable
        {...pointer}
        role="button"
        accessibilityLabel={confirmed ? successLabel + (onReset ? ' Tap to reset' : '') : label}
        accessibilityHint={confirmed ? undefined : 'Drag right or activate to confirm'}
        accessibilityLiveRegion="polite"
        onLayout={e => setWidth(e.nativeEvent.layout.width)}
        disabled={locked}
        onPress={activate}
        style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.track, webStyle, {
          opacity: disabled ? 0.5 : 1, borderRadius: corners,
          backgroundColor: hovered && !locked ? '#39393d' : dark ? '#2e2e32' : '#18181a',
          outlineOffset: -3, outlineColor: '#f5f5f7',
        }]}
      >
        <View aria-hidden style={styles.art}>
          <Animated.View style={[styles.fill, {
            opacity: tint, backgroundColor: accent, borderRadius: corners,
            transform: [{ translateX: Animated.subtract(translateX, travel) }],
          }]} />
          <Animated.View style={[styles.dots, { opacity: dots }]}>
            {Array.from({ length: 10 }, (_, i) => <View key={i} style={styles.dot} />)}
          </Animated.View>
          <Animated.View style={[styles.prompt, { opacity: hint }]}>
            <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.title, {
              color: '#fff', fontSize: compact ? 14 : 16,
            }]}>{confirmed ? '' : label}</Text>
            <View style={styles.arrows}>
              {[0.3, 0.58, 1].map(opacity => (
                <View key={opacity} style={[styles.chevron, { opacity }]} />
              ))}
            </View>
          </Animated.View>
          <Animated.View style={[styles.result, { opacity: confirmed ? fade(0.65, 1) : 0 }]}>
            <Text numberOfLines={2} style={[styles.title, { color: ink, textAlign: 'center' }]}>
              {successLabel}
              {onReset && <Text style={styles.reset}>{'\nTap to reset'}</Text>}
            </Text>
          </Animated.View>
          <Animated.View style={[styles.thumb, {
            transform: [{ translateX }], backgroundColor: accent, borderRadius: Math.max(0, corners - 6),
          }]}>
            <Animated.View style={[styles.disk, { opacity: check, backgroundColor: ink, borderRadius: Math.max(0, corners - 6) }]} />
            <Animated.View style={[styles.arrow, { opacity: Animated.subtract(1, check) }]}>
              <View style={[styles.shaft, { backgroundColor: ink }]} />
              <View style={[styles.head, { borderColor: ink }]} />
            </Animated.View>
            <Animated.View style={[styles.tick, {
              borderColor: accent, opacity: check, transform: [{ rotate: '45deg' }, { scale: check }],
            }]} />
          </Animated.View>
        </View>
      </Pressable>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [confirmed, setConfirmed] = useState(false)
  return (
    <SwipeConfirm
      {...theme}
      confirmed={confirmed}
      onConfirm={() => setConfirmed(true)}
      onReset={() => setConfirmed(false)}
    />
  )
}

const styles = StyleSheet.create({
  wrapper: { width: '100%', maxWidth: 326 },
  track: { height: 60, overflow: 'hidden' },
  art: { flex: 1, pointerEvents: 'none' },
  fill: { ...StyleSheet.absoluteFillObject },
  dots: {
    ...StyleSheet.absoluteFillObject, paddingHorizontal: 26, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'space-between',
  },
  dot: { width: 3, height: 3, backgroundColor: '#fff', borderRadius: 2 },
  prompt: {
    ...StyleSheet.absoluteFillObject, paddingLeft: 61, paddingRight: 19,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  title: { flexShrink: 1, fontSize: 16, letterSpacing: -0.3, fontWeight: '600' },
  arrows: { flexDirection: 'row', alignItems: 'center', gap: 0, width: 24 },
  chevron: {
    width: 9, height: 9, borderRightWidth: 2, borderTopWidth: 2, borderColor: 'white',
    transform: [{ rotate: '45deg' }], borderRadius: 1,
  },
  result: { ...StyleSheet.absoluteFillObject, paddingRight: 45, alignItems: 'center', justifyContent: 'center', gap: 1 },
  reset: { fontSize: 12, fontWeight: '500' },
  thumb: { top: 6, left: 6, width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  disk: { ...StyleSheet.absoluteFillObject },
  arrow: { width: 21, height: 20, justifyContent: 'center' },
  shaft: { height: 2.3, borderRadius: 2 },
  head: {
    width: 14, height: 14, borderTopWidth: 2.4, borderRightWidth: 2.4, right: 2,
    transform: [{ rotate: '45deg' }], position: 'absolute', borderRadius: 1,
  },
  tick: { position: 'absolute', width: 11, height: 21, bottom: 17, borderRightWidth: 3, borderBottomWidth: 3, borderRadius: 1 },
})
