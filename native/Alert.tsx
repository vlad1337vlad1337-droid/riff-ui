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

// Category: Feedback
// https://riffui.com/components/alert/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, Text, View } from 'react-native'
import type { ViewStyle } from 'react-native'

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

function Action({ label, press, theme }: { label: string; press: () => void; theme: Theme }) {
  const c = palette(theme)
  return (
    <Pressable role="button" onPress={press} style={({ pressed }) => ({
      minHeight: 44, paddingHorizontal: 16, alignSelf: 'center', justifyContent: 'center',
      borderRadius: c.radius, backgroundColor: c.ink, opacity: pressed ? 0.8 : 1,
    })}>
      <Text style={{ color: c.surface, fontSize: 14, fontWeight: '600', textAlign: 'center' }}>{label}</Text>
    </Pressable>
  )
}

export type AlertProps = Theme & {
  title: string
  message: string
  action?: { label: string; press: () => void }
  onDismiss?: () => void
  tone?: 'info' | 'success' | 'warning'
}

export function Alert({ title, message, action, onDismiss, tone = 'info', ...theme }: AlertProps) {
  const c = palette(theme)
  const reveal = useReveal(title)
  const color = tone === 'success' ? '#16a078' : tone === 'warning' ? '#ffb737' : c.accent
  return (
    <Animated.View style={[card(c), reveal, { gap: 8 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View aria-hidden style={{ width: 23, height: 23, borderRadius: 12, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
          {tone === 'success' ?
            <View style={{ width: 11, height: 6, borderBottomWidth: 2, borderLeftWidth: 2, borderColor: inkOn(color), transform: [{ rotate: '-45deg' }], marginTop: -2 }} /> :
            <Text style={{ color: inkOn(color), fontWeight: '800', fontSize: 15 }}>{tone === 'warning' ? '!' : 'i'}</Text>}
        </View>
        <Text style={{ color: c.ink, fontWeight: '700', fontSize: 16, letterSpacing: -0.5, flex: 1 }}>{title}</Text>
        {onDismiss && (
          <Pressable role="button" accessibilityLabel="Dismiss" onPress={onDismiss}
            style={({ pressed }) => ({
              minWidth: 44, minHeight: 44, marginVertical: -8, borderRadius: 22, outlineOffset: -3,
              alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1,
            })}>
            {[-45, 45].map(deg => <View key={deg} style={{
              width: 16, height: 2, borderRadius: 1, position: 'absolute', backgroundColor: c.muted,
              transform: [{ rotate: deg + 'deg' }],
            }} />)}
          </Pressable>
        )}
      </View>
      <Text role={tone === 'warning' ? 'alert' : 'status'} accessibilityLiveRegion="polite"
        style={{ color: c.muted, fontSize: 14, lineHeight: 20 }}>{message}</Text>
      {action && <View style={{ marginTop: 4, alignSelf: 'flex-start' }}>
        <Action label={action.label} press={action.press} theme={theme} />
      </View>}
    </Animated.View>
  )
}

export function Example(theme: Theme = {}) {
  const [open, show] = useState(true)
  const [saved, save] = useState(false)
  if (!open) return <Action label="Show alert" press={() => show(true)} theme={theme} />
  return (
    <Alert
      {...theme} tone={saved ? 'success' : 'info'}
      title={saved ? 'Saved offline' : 'Keep a copy'}
      message={saved ? 'Trip notes marked for offline use.' : 'Read your trip notes without a connection.'}
      action={{ label: saved ? 'Undo' : 'Save offline', press: () => save(!saved) }}
      onDismiss={() => { show(false); save(false) }}
    />
  )
}
