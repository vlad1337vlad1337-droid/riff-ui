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
// https://riffui.com/components/carousel/

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import type { ImageSourcePropType, ViewStyle, GestureResponderEvent, PointerEvent } from 'react-native'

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

function useReveal(key: string | number | boolean) {
  const reduced = useReducedMotion()
  const [amount] = useState(() => new Animated.Value(1))
  const prior = useRef(key)
  useEffect(() => {
    const changed = prior.current !== key
    prior.current = key
    if (reduced || !changed) {
      amount.setValue(1)
      return
    }
    amount.setValue(0)
    const anim = Animated.timing(amount, {
      toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web',
    })
    anim.start()
    return () => anim.stop()
  }, [amount, key, reduced])
  return {
    opacity: amount.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
    transform: [{ translateY: amount.interpolate({ inputRange: [0, 1], outputRange: [5, 0] }) }],
  }
}

function card(c: ReturnType<typeof palette>): ViewStyle {
  return {
    width: '100%', maxWidth: 312, alignSelf: 'center', backgroundColor: c.surface,
    borderRadius: c.radius, borderColor: c.line, borderWidth: 1, padding: 16, gap: 14,
  }
}

export type Slide = { title: string; subtitle?: string; image?: ImageSourcePropType; color?: string }

export type CarouselProps = Theme & {
  slides: readonly Slide[]
  index: number
  onChange: (index: number) => void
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

function Cover({ slide, index, color }: { slide: Slide; index: number; color: string }) {
  const ink = inkOn(color)
  return (
    <View style={{ backgroundColor: color, overflow: 'hidden', height: 154, width: '100%' }}>
      {slide.image ?
        <Image source={slide.image} style={StyleSheet.absoluteFill} resizeMode="cover" /> :
        <View aria-hidden style={{ position: 'absolute', right: -54, top: -34, width: 218, height: 218, transform: [{ rotate: (index * 47 + 35) + 'deg' }] }}>
          {Array.from({ length: 20 }, (_, i) => <View key={i} style={{
            width: 84 + 4 * i, height: 202 - 5 * i, borderRadius: index % 3 === 1 ? 30 : 120,
            borderWidth: 1.4, borderColor: ink, position: 'absolute', top: i * 2.5, left: i * 3.4,
            transform: [{ rotate: (i * (index % 2 ? 5 : 3.5)) + 'deg' }], opacity: 0.9,
          }} />)}
        </View>}
      {!slide.image && <Text style={{ color: ink, backgroundColor: color, borderRadius: 8, padding: 5, margin: 9, alignSelf: 'flex-start', fontSize: 13, fontWeight: '700' }}>
        {String(index + 1).padStart(2, '0')}
      </Text>}
    </View>
  )
}

export function Carousel({ slides, index, onChange, ...theme }: CarouselProps) {
  const c = palette(theme)
  const reduced = useReducedMotion()
  const [offset] = useState(() => new Animated.Value(0))
  const [width, measure] = useState(252)
  const current = Math.max(0, Math.min(slides.length - 1, index))
  const slide = slides[current]
  const reveal = useReveal(current)
  const wrap = (i: number) => (i + slides.length) % slides.length

  function settle() {
    if (reduced) return offset.setValue(0)
    Animated.timing(offset, {
      toValue: 0, easing: Easing.out(Easing.cubic), duration: 230, useNativeDriver: Platform.OS !== 'web',
    }).start()
  }
  const last = useRef(current)
  const release = useRef<number | null>(null)
  const direction = useRef<number | null>(null)
  useLayoutEffect(() => {
    if (current !== last.current) {
      const advance = direction.current == null ? (current - last.current + slides.length) % slides.length === 1 : direction.current > 0
      direction.current = null
      // Change the rendered index without moving the neighboring cover under the pointer.
      const distance = release.current
      release.current = null
      offset.setValue(reduced ? 0 : distance == null
        ? (advance ? 1 : -1) * width
        : distance + (distance < 0 ? width : -width))
      last.current = current
    }
    settle()
    return () => offset.stopAnimation()
  }, [current, width, reduced, offset, slides.length])

  const pan = useHorizontalPan(dx => {
    if (slides.length > 1 && !reduced) offset.setValue(Math.max(-width, Math.min(width, dx)))
  }, dx => {
    if (Math.abs(dx) > width * 0.17 && slides.length > 1) {
      release.current = Math.max(-width, Math.min(width, dx))
      onChange(wrap(current + (dx < 0 ? 1 : -1)))
    }
    settle()
  })
  if (!slide) return null
  return (
    <View style={[card(c), { padding: 9, gap: 8 }]}>
      <View {...pan} style={[dragStyle, { overflow: 'hidden', borderRadius: Math.max(0, c.radius - 6) }]}
        onLayout={e => measure(e.nativeEvent.layout.width)}>
        <Animated.View pointerEvents="none" style={{ transform: [{ translateX: offset }] }}>
          {[-1, 0, 1].map(delta => {
            const i = wrap(current + delta)
            const item = slides[i]!
            return (
              <View key={delta} aria-hidden={delta !== 0}
                style={delta === 0 ? undefined : { position: 'absolute', left: delta * width, width: '100%' }}>
                <Cover slide={item} index={i} color={item.color ?? c.accent} />
              </View>
            )
          })}
        </Animated.View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 5 }}>
        <Animated.View accessibilityLiveRegion="polite" style={[{ flex: 1, gap: 2 }, reveal]}>
          <Text style={{ fontSize: 16, color: c.ink, fontWeight: '700', letterSpacing: -0.5 }}>{slide.title}</Text>
          <Text style={{ fontSize: 12, color: c.muted }}>{slide.subtitle || (current + 1) + ' / ' + slides.length}</Text>
        </Animated.View>
        {slides.length > 1 && [-1, 1].map(delta => (
          <Pressable key={delta} role="button" accessibilityLabel={delta < 0 ? 'Previous slide' : 'Next slide'}
            onPress={() => { direction.current = delta; release.current = null; onChange(wrap(current + delta)) }}
            style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1, borderRadius: 22, outlineOffset: -2 })}>
            <View style={{ backgroundColor: c.soft, width: 35, height: 35, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 9, height: 9, borderRightWidth: 2, borderTopWidth: 2, marginLeft: -delta * 2, borderColor: c.ink, transform: [{ rotate: delta > 0 ? '45deg' : '-135deg' }] }} />
            </View>
          </Pressable>
        ))}
      </View>
      <View aria-hidden style={{ flexDirection: 'row', gap: 5, justifyContent: 'center', marginBottom: 4 }}>
        {slides.map((_, i) => <View key={i} style={{ width: i === current ? 18 : 6, height: 6, backgroundColor: i === current ? c.accent : c.line, borderRadius: 3 }} />)}
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [index, set] = useState(0)
  return (
    <Carousel {...theme} index={index} onChange={set}
      slides={[
        { title: 'Orbit', subtitle: 'Form studies' },
        { title: 'Shift', subtitle: 'Form studies', color: '#b7b0ff' },
        { title: 'Coil', subtitle: 'Form studies', color: '#cdf36e' },
      ]} />
  )
}
