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
// https://riffui.com/components/toggle-button/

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

function inkOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? '#000' : '#fff'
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

export type ToggleButtonProps = Theme & {
  label: string
  selectedLabel?: string
  selected: boolean
  onChange: (selected: boolean) => void
  disabled?: boolean
}

export function ToggleButton({
  label, selectedLabel, selected, onChange, disabled = false, ...theme
}: ToggleButtonProps) {
  const c = colors(theme)
  const active = selected ? c.accent : c.surface
  const ink = selected ? inkOn(c.accent) : c.ink
  const mix = useTween(selected ? 1 : 0)
  return (
    <Pressable
      role="button" disabled={disabled} accessibilityLabel={selected ? selectedLabel ?? label : label}
      accessibilityState={{ selected }}
      {...(Platform.OS === 'web' ? { 'aria-pressed': selected } : {})}
      onPress={() => onChange(!selected)}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.button, {
        backgroundColor: !selected && hovered ? c.soft : active, borderColor: selected ? active : c.line, borderRadius: c.radius,
        outlineColor: c.ink, opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
      }]}
    >
      <View style={styles.icon}>
        <Animated.View style={[styles.line, { backgroundColor: ink, transform: [
          { translateX: Animated.multiply(mix, -4) },
          { translateY: Animated.multiply(mix, 2) },
          { rotate: mix.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '45deg'] }) },
          { scaleX: mix.interpolate({ inputRange: [0, 1], outputRange: [1, 0.48] }) },
        ] }]} />
        <Animated.View style={[styles.line, { backgroundColor: ink, transform: [
          { translateX: Animated.multiply(mix, 2) },
          { rotate: mix.interpolate({ inputRange: [0, 1], outputRange: ['-90deg', '-45deg'] }) },
          { scaleX: mix.interpolate({ inputRange: [0, 1], outputRange: [1, 0.9] }) },
        ] }]} />
      </View>
      <Text style={[styles.text, { color: ink }]}>{selected ? selectedLabel ?? label : label}</Text>
    </Pressable>
  )
}

export function Example(theme: Theme = {}) {
  const [saved, save] = React.useState(false)
  return <ToggleButton {...theme} label="Save" selectedLabel="Saved" selected={saved} onChange={save} />
}

const styles = StyleSheet.create({
  button: { minWidth: 128, maxWidth: '100%', paddingHorizontal: 17, paddingVertical: 10, borderWidth: 1, minHeight: 50, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' },
  icon: { width: 16, height: 16, justifyContent: 'center', alignItems: 'center' },
  line: { position: 'absolute', width: 15, height: 2, borderRadius: 2 },
  text: { fontWeight: '600', fontSize: 15, letterSpacing: -0.3, flexShrink: 1 },
})
