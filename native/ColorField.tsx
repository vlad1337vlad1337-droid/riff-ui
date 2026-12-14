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

// Category: Colors
// https://riffui.com/components/color-field/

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

function parseHex(input: string) {
  const raw = input.trim().replace(/^#/, '').toUpperCase()
  if (!/^([0-9A-F]{3}|[0-9A-F]{6})$/.test(raw)) return null
  return '#' + (raw.length === 3 ? raw.split('').map(n => n + n).join('') : raw)
}

export type ColorFieldProps = Theme & {
  label: string
  value: string
  onChange: (hex: string) => void
}

export function ColorField({ label, value, onChange, ...theme }: ColorFieldProps) {
  const c = palette(theme)
  const [draft, setDraft] = useState(value.toUpperCase())
  const [focused, focus] = useState(false)
  const [error, showError] = useState(false)
  const committed = useRef(value)
  useEffect(() => {
    committed.current = value
    setDraft(value.toUpperCase())
    showError(false)
  }, [value])
  const color = parseHex(draft)
  const feedback = useReveal(error)
  function submit() {
    if (!color) return showError(true)
    setDraft(color)
    showError(false)
    if (committed.current !== color) {
      committed.current = color
      onChange(color)
    }
  }
  return (
    <View style={s.root}>
      <Text style={[s.label, { color: c.text }]}>{label}</Text>
      <View style={[s.inputRow, {
        boxShadow: focused ? '0 0 0 3px ' + c.text + '1c' : undefined, borderColor: error ? c.danger : focused ? c.focus : c.input, backgroundColor: c.surface, borderRadius: c.radius }]}>
        <View style={[s.sample, { borderColor: c.text + '42', backgroundColor: color || parseHex(value) || c.soft, marginLeft: 12, borderRadius: c.radius / 2 }]} />
        <TextInput value={draft} onChangeText={text => { setDraft(text); showError(false) }}
          accessibilityLabel={label} autoCapitalize="characters" autoCorrect={false} selectTextOnFocus
          placeholder="#RRGGBB" placeholderTextColor={c.muted} returnKeyType="done"
          onFocus={() => focus(true)} onBlur={() => { focus(false); submit() }} onSubmitEditing={submit}
          style={[s.input, s.digits, { outlineStyle: 'solid', outlineWidth: 0, outlineColor: 'transparent', color: c.text, fontWeight: '500' }]} />
        <Text style={[s.tiny, { color: c.muted, marginRight: 12 }]}>HEX</Text>
      </View>
      <Animated.Text role={error ? 'alert' : undefined} style={[s.small, feedback, {color: error ? c.danger : c.muted}]}>
        {error ? 'Use 3 or 6 hex digits.' : 'Enter a hex code and press Done.'}
      </Animated.Text>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const accent = palette(theme).accent.toUpperCase()
  const [color, setColor] = useState(accent)
  useEffect(() => setColor(accent), [accent])
  return <ColorField {...theme} label="Brand color" value={color} onChange={setColor} />
}

const s = StyleSheet.create({
  root: { width: '100%', maxWidth: 286, gap: 8, alignSelf: 'center' },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  small: { fontSize: 13, lineHeight: 18, flexShrink: 1 },
  tiny: { fontSize: 12, fontWeight: '500', letterSpacing: -0.15, flexShrink: 1 },
  digits: { fontVariant: ['tabular-nums'] },
  inputRow: { minHeight: 50, borderWidth: 1, flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, minWidth: 0, minHeight: 48, paddingVertical: 10, paddingHorizontal: 12, fontSize: 16 },
  sample: { width: 25, height: 25, borderWidth: 1, borderColor: '#0000001f', borderRadius: 13 },
})
