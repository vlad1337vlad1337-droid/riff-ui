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
// https://riffui.com/components/link-button/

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

export type LinkButtonProps = Theme & {
  label: string
  onPress: () => void
  external?: boolean
}

export function LinkButton({ label, onPress, external = false, ...theme }: LinkButtonProps) {
  const c = colors(theme)
  const [pressed, press] = React.useState(false)
  const [hover, setHover] = React.useState(false)
  const mix = useTween(pressed ? 1 : hover ? 0.68 : 0, 140)
  return (
    <Pressable
      role="link" accessibilityLabel={label} onPress={onPress}
      onHoverIn={() => setHover(true)} onHoverOut={() => setHover(false)}
      onPressIn={() => press(true)} onPressOut={() => press(false)}
      style={[styles.link, { borderRadius: c.radius, outlineColor: c.ink }]}
    >
      <View style={{ flexShrink: 1 }}>
        <Text style={[styles.text, { color: c.ink }]}>{label}</Text>
        <View style={[styles.underline, { backgroundColor: c.accent, borderRadius: c.radius }]} />
      </View>
      <Animated.View aria-hidden style={[styles.arrow, {
        transform: [{ rotate: external ? '-45deg' : '0deg' }, { translateX: Animated.multiply(mix, 3) }],
      }]}>
        <View style={{ width: 15, height: 1.6, backgroundColor: c.ink }} />
        <View style={[styles.tip, { borderColor: c.ink }]} />
      </Animated.View>
    </Pressable>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [details, setDetails] = React.useState(false)
  return (
    <View style={{ minHeight: 76, justifyContent: 'flex-end', gap: 6, alignItems: 'center' }}>
      {details && <Text style={{ color: c.ink, textAlign: 'center', fontSize: 14 }}>Delivery takes 2–3 days.</Text>}
      <LinkButton {...theme} label={details ? 'Back to order' : 'Delivery details'} onPress={() => setDetails(!details)} />
    </View>
  )
}

const styles = StyleSheet.create({
  link: { minHeight: 48, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 8 },
  text: { fontWeight: '600', letterSpacing: -0.3, fontSize: 16 },
  underline: { height: 2, marginTop: 1 },
  arrow: { width: 16, height: 16, justifyContent: 'center' },
  tip: { position: 'absolute', right: 1, width: 9, height: 9, borderTopWidth: 1.6, borderRightWidth: 1.6, transform: [{ rotate: '45deg' }] },
})
