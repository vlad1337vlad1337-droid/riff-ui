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
// https://riffui.com/components/fieldset/

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'

type TouchState = { pressed: boolean; hovered?: boolean }
type Theme = { accent?: string; dark?: boolean; radius?: number }

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent, radius, dark,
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

// Preserve the hue of thin indicators when the accent approaches the surface.
function indicatorColor(hex: string, darkSurface: boolean) {
  if (!/^#[a-f\d]{6}$/i.test(hex)) return hex
  const channels = [1, 3, 5].map(i => {
    const n = parseInt(hex.slice(i, i + 2), 16) / 255
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
  })
  const level = channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
  const target = darkSurface ? Math.max(level, 0.26) : Math.min(level, 0.21)
  if (target === level) return hex
  const end = darkSurface ? 1 : 0
  return '#' + channels.map(n => {
    const linear = n + (end - n) * (target - level) / (end - level)
    const srgb = linear <= 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055
    return Math.round(255 * srgb).toString(16).padStart(2, '0')
  }).join('')
}

export type FieldsetProps = Theme & {
  legend: string
  description?: string
  children: ReactNode
  collapsible?: boolean
}

export function Fieldset({ legend, description, children, collapsible = false, ...theme }: FieldsetProps) {
  const c = palette(theme)
  const [expanded, setExpanded] = useState(true)
  const shown = !collapsible || expanded
  const motion = useReveal(shown)
  const title = <Text role="heading" aria-level={2} style={[s.title, {color: c.text}]}>{legend}</Text>
  return (
    <View style={[s.card, { borderColor: c.line, borderRadius: c.radius + 5, backgroundColor: c.surface }]}>
      {collapsible ? (
        <Pressable role="button" accessibilityLabel={legend} aria-expanded={expanded} onPress={() => setExpanded(!expanded)}
          style={({ pressed, hovered }: TouchState) => [s.between, {minHeight: 44, outlineColor: c.text, borderRadius: c.radius, backgroundColor: pressed || hovered ? c.soft : 'transparent'}]}>
          {title}
          <View style={[s.arrow, {borderColor: indicatorColor(c.accent, c.dark), marginRight: 4, transform: [{rotate: expanded ? '-45deg' : '135deg'}]}]} />
        </Pressable>
      ) : title}
      {!!description && <Text style={[s.small, {color: c.muted}]}>{description}</Text>}
      <Animated.View style={[motion, {display: shown ? 'flex' : 'none', gap: 10}]}>
        {children}
      </Animated.View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const c = palette(theme)
  const [focused, focus] = useState('')
  const [name, setName] = useState('Mira')
  const [city, setCity] = useState('Florence')
  return (
    <Fieldset {...theme} legend="Profile" collapsible>
      <TextInput onFocus={() => focus('name')} onBlur={() => focus('')} value={name} onChangeText={setName} accessibilityLabel="Display name" placeholderTextColor={c.muted} placeholder="Display name"
        style={{ boxShadow: focused === 'name' ? '0 0 0 3px ' + c.text + '1c' : undefined, outlineStyle: 'solid', outlineWidth: 0, outlineColor: 'transparent',
          minHeight: 48, paddingHorizontal: 10, fontSize: 16, color: c.text, borderWidth: 1, borderRadius: c.radius, borderColor: focused === 'name' ? c.focus : c.input }} />
      <TextInput onFocus={() => focus('city')} onBlur={() => focus('')} value={city} onChangeText={setCity} accessibilityLabel="City" placeholderTextColor={c.muted} placeholder="City"
        style={{ boxShadow: focused === 'city' ? '0 0 0 3px ' + c.text + '1c' : undefined, outlineStyle: 'solid', outlineWidth: 0, outlineColor: 'transparent',
          minHeight: 48, paddingHorizontal: 10, fontSize: 16, color: c.text, borderWidth: 1, borderRadius: c.radius, borderColor: focused === 'city' ? c.focus : c.input }} />
    </Fieldset>
  )
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 312, borderWidth: 1, padding: 12, gap: 10, alignSelf: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { fontSize: 17, fontWeight: '600', letterSpacing: -0.45, flexShrink: 1 },
  small: { fontSize: 13, lineHeight: 18, flexShrink: 1 },
  arrow: { width: 8, height: 8, borderTopWidth: 2, borderRightWidth: 2, borderRadius: 1 },
})
