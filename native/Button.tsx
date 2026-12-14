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
// https://riffui.com/components/button/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Platform, Animated, ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'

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
      toValue: target, stiffness: 390, damping: 27, mass: 0.76, overshootClamping: true,
      useNativeDriver: Platform.OS !== 'web',
    })
    animation.start()
    return () => animation.stop()
  }, [target, reduced, position])
  return position
}

export type ButtonProps = Theme & {
  label: string
  onPress: () => void
  variant?: 'solid' | 'outline'
  disabled?: boolean
  loading?: boolean
  selected?: boolean
}

// Choose readable text for a six-digit hex fill.
function foreground(fill: string) {
  const values = /^#[a-f\d]{6}$/i.test(fill) ? fill.slice(1).match(/../g)! : ['ff', '54', '25']
  const [r, g, b] = values.map(pair => {
    const c = parseInt(pair, 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#000' : '#fff'
}

export function Button({
  label, onPress, variant = 'solid', disabled = false, loading = false,
  selected, accent = '#ff5425', dark = false, radius = 14,
}: ButtonProps) {
  const reduced = useReducedMotion()
  const [hover, setHover] = useState(false)
  const [pressed, setPressed] = useState(false)
  const scale = useSpring(pressed && !reduced ? 0.975 : 1, reduced)
  const solid = variant === 'solid'
  const color = solid ? foreground(accent) : dark ? '#fafafa' : '#171717'
  const blocked = loading || disabled

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        role="button"
        accessibilityLabel={label}
        accessibilityState={{ selected }}
        aria-busy={loading}
        aria-pressed={selected}
        disabled={blocked}
        onPress={onPress}
        onHoverIn={() => setHover(true)} onHoverOut={() => setHover(false)}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        style={[styles.button, {
          borderRadius: radius,
          backgroundColor: solid ? accent : 'transparent',
          borderColor: solid ? accent : dark ? '#59595e' : '#c9c9ce',
          outlineColor: dark ? '#fff' : '#191919', opacity: disabled ? 0.45 : pressed ? 0.8 : hover ? 0.92 : 1,
        }]}
      >
        {loading && <ActivityIndicator aria-hidden animating={!reduced} hidesWhenStopped={false} size="small" color={color} />}
        <Text style={[styles.label, { color }]}>{label}</Text>
      </Pressable>
    </Animated.View>
  )
}

export function Example(theme: Theme = {}) {
  const [following, setFollowing] = useState(false)
  return (
    <View style={styles.example}>
      <Button
        {...theme}
        label={following ? 'Following' : 'Follow'}
        variant={following ? 'outline' : 'solid'}
        selected={following}
        onPress={() => setFollowing(current => !current)}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48, minWidth: 132, maxWidth: '100%', paddingVertical: 11, paddingHorizontal: 22,
    alignItems: 'center', justifyContent: 'center', gap: 8,
    flexDirection: 'row', borderWidth: 1,
  },
  label: { fontSize: 16, fontWeight: '600', letterSpacing: -0.3, flexShrink: 1 },
  example: { width: 146, maxWidth: '100%' },
})
