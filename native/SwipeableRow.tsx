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

// Category: Inputs
// https://riffui.com/components/swipeable-row/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, Text, View } from 'react-native'
import type { ViewStyle, GestureResponderEvent, PointerEvent } from 'react-native'

type TouchState = { pressed: boolean; hovered?: boolean }
type Theme = { accent?: string; dark?: boolean; radius?: number }

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent, radius, dark,
    ink: dark ? '#fbfbfb' : '#171717',
    muted: dark ? '#bcbcc2' : '#656568',
    surface: dark ? '#202022' : '#fff',
    soft: dark ? '#333335' : '#f3f3f5',
    line: dark ? '#3d3d40' : '#e8e8eb',
  }
}

function inkOn(hex: string) {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? '#000' : '#fff'
}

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

function card(c: ReturnType<typeof palette>): ViewStyle {
  return {
    width: '100%', maxWidth: 312, alignSelf: 'center', backgroundColor: c.surface,
    borderRadius: c.radius, borderColor: c.line, borderWidth: 1, padding: 16, gap: 14,
  }
}

export type SwipeableRowProps = Theme & {
  title: string
  detail?: string
  action: string
  onAction: () => void
}

// Retain vertical scrolling. Horizontal drags get a native responder or browser pointer capture.
function useHorizontalPan(move: (dx: number) => void, finish: (dx: number) => void) {
  const pointer = useRef({ x: 0, y: 0, active: false, horizontal: false })
  function begin(x: number, y: number) {
    pointer.current = { x, y, active: true, horizontal: false }
  }
  function update(x: number, y: number) {
    const start = pointer.current
    if (!start.active) return
    const dx = x - start.x, dy = y - start.y
    if (!start.horizontal) {
      if (Math.abs(dx) < 6) return
      if (Math.abs(dx) < Math.abs(dy)) {
        start.active = false
        return
      }
      start.horizontal = true
    }
    move(dx)
  }
  function end(x: number, cancelled = false) {
    const start = pointer.current
    if (start.active && start.horizontal) finish(cancelled ? 0 : x - start.x)
    start.active = false
  }
  if (Platform.OS === 'web') {
    return {
      onPointerDown(e: PointerEvent) {
        const { clientX, clientY, button, pointerId, isPrimary } = e.nativeEvent
        if (!isPrimary || button !== 0) return
        const receiver = e.currentTarget as unknown as { setPointerCapture?(id: number): void }
        receiver.setPointerCapture?.(pointerId)
        begin(clientX, clientY)
      },
      onPointerMove({ nativeEvent: e }: PointerEvent) { if (e.isPrimary) update(e.clientX, e.clientY) },
      onPointerUp({ nativeEvent: e }: PointerEvent) { if (e.isPrimary) end(e.clientX) },
      onPointerCancel() { end(0, true) },
    }
  }
  return {
    onStartShouldSetResponder({ nativeEvent: e }: GestureResponderEvent) {
      begin(e.pageX, e.pageY)
      return false
    },
    onMoveShouldSetResponder({ nativeEvent: e }: GestureResponderEvent) {
      return Math.abs(e.pageX - pointer.current.x) > Math.max(6, Math.abs(e.pageY - pointer.current.y))
    },
    onResponderGrant({ nativeEvent: e }: GestureResponderEvent) { update(e.pageX, e.pageY) },
    onResponderMove({ nativeEvent: e }: GestureResponderEvent) { update(e.pageX, e.pageY) },
    onResponderRelease({ nativeEvent: e }: GestureResponderEvent) { end(e.pageX) },
    onResponderTerminate() { end(0, true) },
  }
}

const dragStyle = Platform.OS === 'web'
  ? { touchAction: 'pan-y', userSelect: 'none' } as ViewStyle
  : undefined

export function SwipeableRow({ title, detail, action, onAction, ...theme }: SwipeableRowProps) {
  const c = palette(theme)
  const reduced = useReducedMotion()
  const [open, setOpen] = useState(false)
  const [offset] = useState(() => new Animated.Value(0))
  const distance = 82
  function settle(show: boolean) {
    setOpen(show)
    const toValue = show ? -distance : 0
    if (reduced) return offset.setValue(toValue)
    Animated.timing(offset, {
      toValue, duration: 185, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web',
    }).start()
  }
  useEffect(() => () => offset.stopAnimation(), [offset])
  const pan = useHorizontalPan(dx => {
    if (!reduced) offset.setValue(Math.min(0, Math.max(-distance, dx - (open ? distance : 0))))
  }, dx => settle(Math.abs(dx) < 28 ? open : dx < 0))

  return (
    <View style={{ width: '100%', maxWidth: 312, alignSelf: 'center', overflow: 'hidden', borderRadius: c.radius }}>
      <Animated.View style={[card(c), {
        flexDirection: 'row', alignItems: 'center', transform: [{ translateX: offset }],
        padding: 0, gap: 0, minHeight: 76, zIndex: 1,
      }]}>
        <View {...pan} style={[dragStyle, { flex: 1, paddingLeft: 14, paddingVertical: 15, gap: 4 }]}>
          <Text style={{ color: c.ink, fontWeight: '700', fontSize: 16, letterSpacing: -0.45 }}>{title}</Text>
          {!!detail && <Text style={{ color: c.muted, fontSize: 13 }}>{detail}</Text>}
        </View>
        <Pressable role="button" accessibilityLabel={(open ? 'Hide ' : 'Reveal ') + action}
          accessibilityState={{ expanded: open }} onPress={() => settle(!open)}
          style={({ pressed, hovered }: TouchState) => ({ opacity: pressed ? 0.7 : hovered ? 0.86 : 1, width: 46, height: 46, justifyContent: 'center', alignItems: 'center', flexDirection: 'row' })}>
          {[0, 1].map(i => <View key={i} style={{
            width: 9, height: 9, borderRightWidth: 2, borderTopWidth: 2, borderColor: c.ink,
            opacity: i === 0 ? 1 : 0.45, transform: [{ rotate: open ? '45deg' : '-135deg' }],
          }} />)}
        </Pressable>
      </Animated.View>
      <Pressable role="button" disabled={!open} aria-hidden={!open}
        onPress={() => { settle(false); onAction() }}
        style={({ pressed, hovered }: TouchState) => ({
          position: 'absolute', width: distance + c.radius, paddingLeft: c.radius,
          top: 1, bottom: 1, right: 1, borderRadius: c.radius, alignItems: 'center', justifyContent: 'center',
          backgroundColor: c.accent, opacity: pressed ? 0.8 : hovered ? 0.86 : 1,
        })}>
        <Text style={{ color: inkOn(c.accent), fontWeight: '700', fontSize: 14 }}>{action}</Text>
      </Pressable>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [pinned, pin] = useState(false)
  return <SwipeableRow {...theme} title="Studio notes" detail={pinned ? 'Pinned' : 'Swipe left for actions'}
    action={pinned ? 'Unpin' : 'Pin'} onAction={() => pin(!pinned)} />
}
