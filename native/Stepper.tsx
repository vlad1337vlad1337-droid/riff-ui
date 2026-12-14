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
// https://riffui.com/components/stepper/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Platform, Animated, Pressable, StyleSheet, View } from 'react-native'

type TouchState = { pressed: boolean; hovered?: boolean }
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

export type StepperProps = Theme & {
  label: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
}

export function Stepper({
  label, value, onChange, min = 0, max = 99,
  accent = '#ff5425', dark = false, radius = 14,
}: StepperProps) {
  const count = Math.max(min, Math.min(value, max))
  const reduced = useReducedMotion()
  const [scale] = useState(() => new Animated.Value(1))
  const previous = useRef(count)
  useEffect(() => {
    const changed = previous.current !== count
    previous.current = count
    if (!changed || reduced) return scale.setValue(1)
    scale.setValue(0.95)
    const animation = Animated.spring(scale, {
      toValue: 1, stiffness: 380, damping: 28, mass: 0.8, overshootClamping: true,
      useNativeDriver: Platform.OS !== 'web',
    })
    animation.start()
    return () => animation.stop()
  }, [scale, count, reduced])
  const color = dark ? '#fafafa' : '#171717'

  function action(delta: -1 | 1) {
    const increment = delta > 0
    const disabled = increment ? count >= max : count <= min
    const next = Math.max(min, Math.min(max, count + delta))
    return (
      <Pressable
        role="button"
        accessibilityLabel={(increment ? 'Increase ' : 'Decrease ') + label}
        disabled={disabled}
        onPress={() => onChange(next)}
        style={({ pressed, hovered }: TouchState) => [styles.action, {
          borderRadius: radius, backgroundColor: dark ? '#29292c' : '#f1f1f3',
          opacity: disabled ? 0.4 : pressed ? 0.7 : hovered ? 0.86 : 1,
        }]}
      >
        {increment && <View style={[StyleSheet.absoluteFillObject, {
          borderRadius: radius, backgroundColor: accent, opacity: 0.22,
        }]} />}
        <View style={[styles.stroke, { backgroundColor: color }]} />
        {increment && <View style={[styles.stroke, styles.vertical, { backgroundColor: color }]} />}
      </Pressable>
    )
  }

  return (
    <View style={styles.row}>
      {action(-1)}
      <Animated.Text
        accessibilityLabel={label + ', ' + count}
        accessibilityLiveRegion="polite"
        style={[styles.count, { color, transform: [{ scale }] }]}
      >
        {count}
      </Animated.Text>
      {action(1)}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [quantity, setQuantity] = useState(2)
  return <Stepper {...theme} label="quantity" value={quantity} onChange={setQuantity} min={1} max={10} />
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  action: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  stroke: { width: 16, height: 2, borderRadius: 2 },
  vertical: { position: 'absolute', transform: [{ rotate: '90deg' }] },
  count: { minWidth: 48, fontSize: 20, fontWeight: '600', fontVariant: ['tabular-nums'], textAlign: 'center' },
})
