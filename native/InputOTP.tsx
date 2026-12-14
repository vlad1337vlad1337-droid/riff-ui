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
// https://riffui.com/components/input-otp/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, Text, TextInput, View } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent, radius,
    text: dark ? '#f6f6f7' : '#171719',
    muted: dark ? '#c1c1c5' : '#606067',
    line: dark ? '#4a4a50' : '#dddddf',
    input: dark ? '#898991' : '#88888e',
    focus: dark ? '#d2d2d7' : '#46464a',
    surface: dark ? '#252527' : '#fff',
    soft: dark ? '#343438' : '#f1f1f3',
    danger: dark ? '#ffa8a2' : '#ad2921',
  }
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
  const [progress] = useState(() => new Animated.Value(1))
  const previous = useRef(key)
  useEffect(() => {
    const changed = key !== previous.current
    previous.current = key
    if (!changed || reduced) return progress.setValue(1)
    progress.setValue(0)
    const animation = Animated.timing(progress, {
      toValue: 1, duration: 145, easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    })
    animation.start()
    return () => animation.stop()
  }, [key, progress, reduced])
  return {
    opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }),
  }
}

export type InputOTPProps = Theme & {
  label: string
  value: string
  onChange: (text: string) => void
  length?: number
  onComplete?: (code: string) => void
}

export function InputOTP({ label, value, onChange, length = 6, onComplete, ...theme }: InputOTPProps) {
  const c = palette(theme)
  const size = Math.max(4, Math.min(8, Math.floor(length)))
  const digits = value.replace(/\D/g, '').slice(0, size)
  const [focused, focus] = useState(false)
  const [cursor, setCursor] = useState(digits.length)
  const reveal = useReveal(digits.length)
  function update(text: string) {
    const next = text.replace(/\D/g, '').slice(0, size)
    setCursor(next.length)
    onChange(next)
    if (next.length === size && next !== digits) onComplete?.(next)
  }
  return (
    <View style={s.root}>
      <View style={s.between}>
        <Text style={[s.label, { color: c.text }]}>{label}</Text>
        <Text accessibilityLiveRegion="polite" style={[s.tiny, { color: c.muted }]}>
          {digits.length === size ? 'Complete' : digits.length + ' / ' + size}
        </Text>
      </View>
      <View>
        <View aria-hidden style={[s.row, { gap: size > 6 ? 4 : 7 }]}>
          {Array.from({ length: size }, (_, i) => {
            const active = focused && Math.min(cursor, size - 1) === i
            return (
              <View key={i} style={[s.slot, {
                borderRadius: Math.min(12, c.radius),
                borderColor: active ? c.focus : c.input,
                boxShadow: active ? '0 0 0 3px ' + c.text + '1c' : undefined,
                borderWidth: active ? 2 : 1, backgroundColor: c.surface,
              }]}>
                <Animated.Text style={[s.digit, s.digits, { color: c.text },
                  i === digits.length - 1 ? reveal : null]}>{digits[i] ?? ''}</Animated.Text>
                {!digits[i] && <View style={[s.dot, { backgroundColor: active ? c.accent : c.line }]} />}
              </View>
            )
          })}
        </View>
        <TextInput
          accessibilityLabel={label}
          value={digits}
          onChangeText={update}
          onFocus={() => focus(true)}
          onBlur={() => focus(false)}
          onSelectionChange={e => setCursor(e.nativeEvent.selection.end)}
          keyboardType="number-pad"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          caretHidden
          style={[StyleSheet.absoluteFill, { opacity: 0, fontSize: 20, letterSpacing: 22 }]}
        />
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [code, edit] = useState('421')
  return <InputOTP {...theme} label="Verification code" value={code} onChange={edit} />
}

const s = StyleSheet.create({
  root: { width: '100%', maxWidth: 286, gap: 8, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  tiny: { fontSize: 12, fontWeight: '500', letterSpacing: -0.15, flexShrink: 1 },
  digits: { fontVariant: ['tabular-nums'] },
  dot: { width: 6, height: 6, borderRadius: 4 },
  slot: { flex: 1, minHeight: 50, alignItems: 'center', justifyContent: 'center' },
  digit: { fontSize: 22, fontWeight: '600' },
})
