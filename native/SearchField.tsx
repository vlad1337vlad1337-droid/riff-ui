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
// https://riffui.com/components/search-field/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'

type TouchState = { pressed: boolean; hovered?: boolean }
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

export type SearchFieldProps = Theme & {
  label: string
  value: string
  onChange: (text: string) => void
  placeholder?: string
  onSubmit?: (text: string) => void
}

export function SearchField({ label, value, onChange, placeholder = 'Search', onSubmit, ...theme }: SearchFieldProps) {
  const c = palette(theme)
  const input = useRef<TextInput>(null)
  const [focused, focus] = useState(false)
  const reveal = useReveal(Boolean(value))
  return (
    <View style={[s.inputRow, {
        boxShadow: focused ? '0 0 0 3px ' + c.text + '1c' : undefined,
      width: '100%', backgroundColor: c.surface, borderColor: focused ? c.focus : c.input,
      borderRadius: c.radius,
    }]}>
      <View aria-hidden style={[s.lens, { borderColor: c.muted }]}>
        <View style={[s.handle, { backgroundColor: c.muted }]} />
      </View>
      <TextInput
        ref={input} accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        returnKeyType="search"
        onSubmitEditing={() => onSubmit?.(value)}
        onFocus={() => focus(true)} onBlur={() => focus(false)}
        placeholder={placeholder} placeholderTextColor={c.muted}
        autoCapitalize="none" autoCorrect={false}
        selectionColor={c.accent}
        style={[s.input, { outlineStyle: 'solid', outlineWidth: 0, outlineColor: 'transparent', color: c.text }]}
      />
      {value.length > 0 && (
        <Pressable
          role="button" accessibilityLabel="Clear search"
          onPress={() => { onChange(''); input.current?.focus() }}
          style={({ pressed, hovered }: TouchState) => [s.iconButton, { opacity: pressed ? 0.55 : hovered ? 0.86 : 1 }]}
        >
          <Animated.View style={[s.mark, reveal, { backgroundColor: c.soft }]}>
            <View style={[s.cross, { backgroundColor: c.text, transform: [{ rotate: '45deg' }] }]} />
            <View style={[s.cross, { position: 'absolute', backgroundColor: c.text, transform: [{ rotate: '-45deg' }] }]} />
          </Animated.View>
        </Pressable>
      )}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const c = palette(theme)
  const [query, search] = useState('card')
  const items = ['Profile card', 'Image card', 'Calendar', 'Switch']
  const results = items.filter(item => item.toLowerCase().includes(query.toLowerCase()))
  return (
    <View style={{ width: '100%', maxWidth: 284, gap: 10 }}>
      <SearchField {...theme} label="Search components" value={query} onChange={search} />
      <Text accessibilityLiveRegion="polite" style={{ color: c.muted, lineHeight: 20, minHeight: 40 }}>
        {results.length ? results.join(' · ') : 'No matches'}
      </Text>
    </View>
  )
}

const s = StyleSheet.create({
  inputRow: { minHeight: 50, borderWidth: 1, flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, minWidth: 0, minHeight: 48, paddingVertical: 10, paddingHorizontal: 12, fontSize: 16 },
  iconButton: { width: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  mark: { width: 19, height: 19, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  lens: { width: 15, height: 15, borderWidth: 2, borderRadius: 8, marginLeft: 14, marginBottom: 2 },
  handle: { width: 7, height: 2, borderRadius: 2, position: 'absolute', right: -6, bottom: -3, transform: [{ rotate: '45deg' }] },
  cross: { height: 1.8, width: 11, borderRadius: 1 },
})
