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
// https://riffui.com/components/segmented-control/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Platform, Animated, I18nManager, Pressable, StyleSheet, Text, View } from 'react-native'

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

function useSpring(target: number, reduced: boolean) {
  const [position] = useState(() => new Animated.Value(target))
  const last = useRef(target)
  useEffect(() => {
    const changed = last.current !== target
    last.current = target
    if (!changed || reduced) return position.setValue(target)
    const animation = Animated.spring(position, {
      toValue: target, stiffness: 390, damping: 27, mass: 0.76,
      useNativeDriver: Platform.OS !== 'web',
    })
    animation.start()
    return () => animation.stop()
  }, [target, reduced, position])
  return position
}

export type SegmentedControlProps = Theme & {
  label: string
  options: readonly string[]
  value: string
  onChange: (value: string) => void
}

export function SegmentedControl({
  label, options, value, onChange, accent = '#ff5425', dark = false, radius = 14,
}: SegmentedControlProps) {
  const reduced = useReducedMotion()
  const index = options.indexOf(value)
  const position = useSpring(Math.max(0, index), reduced)
  const width = 100 / Math.max(1, options.length)
  const [railWidth, setRailWidth] = useState(0)
  const step = railWidth / Math.max(1, options.length)
  const translateX = position.interpolate({
    inputRange: [0, 1], outputRange: [0, I18nManager.isRTL ? -step : step],
  })
  const refs = useRef<(View | null)[]>([])
  function keyboard(i: number) {
    if (Platform.OS !== 'web') return {}
    return {
      onKeyDown(e: { key: string; preventDefault(): void }) {
        const direction = I18nManager.isRTL ? -1 : 1
        const n = options.length
        const keys: Record<string, number> = {
          ArrowRight: i + direction, ArrowLeft: i - direction, ArrowDown: i + 1,
          ArrowUp: i - 1, Home: 0, End: n - 1,
        }
        const target = keys[e.key]
        if (typeof target !== 'number') return
        e.preventDefault()
        const next = (target + n) % n
        refs.current[next]?.focus()
        onChange(options[next]!)
      },
    }
  }
  const panel = dark ? '#444448' : '#fff'
  const color = dark ? '#fafafa' : '#171717'
  const muted = dark ? '#c1c1c6' : '#55555b'
  return (
    <View
      role="radiogroup"
      accessibilityLabel={label}
      style={[styles.track, { borderRadius: radius, backgroundColor: dark ? '#27272a' : '#efeff1' }]}
    >
      {index >= 0 && (
        <View aria-hidden style={styles.rail} onLayout={e => setRailWidth(e.nativeEvent.layout.width)}>
          <Animated.View style={[styles.selection, {
            width: `${width}%`, backgroundColor: panel, borderRadius: Math.max(0, radius - 4),
            start: railWidth ? 0 : `${width * index}%`, transform: [{ translateX }],
          }]}>
            <View style={[styles.indicator, { backgroundColor: accent }]} />
          </Animated.View>
        </View>
      )}
      {options.map((option, i) => {
        const active = option === value
        return (
          <Pressable
            key={option} {...keyboard(i)}
            ref={node => { refs.current[i] = node }}
            tabIndex={active || (index < 0 && !i) ? 0 : -1}
            role="radio"
            aria-checked={active}
            accessibilityLabel={option}
            onPress={() => onChange(option)}
            style={({ pressed }) => [styles.segment, {
              borderRadius: Math.max(0, radius - 4),
              opacity: pressed ? 0.7 : 1, outlineOffset: -2, outlineColor: color,
            }]}
          >
            <Text style={[styles.label, { color: active ? color : muted }]}>{option}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [period, setPeriod] = useState('Week')
  return (
    <View style={styles.example}>
      <SegmentedControl
        {...theme}
        label="Period"
        options={['Day', 'Week', 'Month']}
        value={period}
        onChange={setPeriod}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', padding: 4 },
  rail: { position: 'absolute', top: 4, left: 4, right: 4, bottom: 4 },
  selection: { position: 'absolute', top: 0, bottom: 0, alignItems: 'center' },
  segment: {
    minHeight: 48, paddingVertical: 11, paddingHorizontal: 2,
    justifyContent: 'center', alignItems: 'center', flex: 1,
  },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.3, textAlign: 'center' },
  indicator: { height: 3, width: 15, position: 'absolute', bottom: 6, borderRadius: 2 },
  example: { width: 238, maxWidth: '100%' },
})
