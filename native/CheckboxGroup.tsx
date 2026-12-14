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
// https://riffui.com/components/checkbox-group/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

type TouchState = { pressed: boolean; hovered?: boolean }
// Non-button roles in React Native Web need an explicit Space shortcut.
const spaceKey = Platform.OS === 'web' ? {
  onKeyDown(e: { key: string; repeat?: boolean; currentTarget: { click(): void; tagName: string }; preventDefault(): void }) {
    if (e.key !== ' ' || e.currentTarget.tagName === 'BUTTON') return
    e.preventDefault()
    if (!e.repeat) e.currentTarget.click()
  },
} : {}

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

// Use black or white text with the stronger contrast against a six-digit hex fill.
function foreground(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const n = parseInt(hex.slice(i, i + 2), 16) / 255
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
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

export type CheckboxGroupProps = Theme & {
  label: string
  options: readonly string[]
  value: readonly string[]
  onChange: (selected: string[]) => void
}

export function CheckboxGroup({ label, options, value, onChange, ...theme }: CheckboxGroupProps) {
  const c = palette(theme)
  const count = options.filter(item => value.includes(item)).length
  const motion = useReveal(count)
  const all = count === options.length
  function toggle(item: string) {
    onChange(value.includes(item) ? value.filter(v => v !== item) : [...value, item])
  }
  return (
    <View style={s.root}>
      <View style={[s.row, {gap: 8, minHeight: 30}]}>
        <Text style={[s.label, {color: c.text}]}>{label}</Text>
        <Animated.Text style={[s.tiny, s.digits, motion, {color: c.muted}]} accessibilityLiveRegion="polite">
          {count}/{options.length}
        </Animated.Text>
        <View style={s.fill} />
        <Pressable role="button" disabled={!options.length} onPress={() => onChange(all ? [] : [...options])}
          style={({ pressed, hovered }: TouchState) => [s.center, {minHeight: 44, opacity: pressed ? 0.6 : hovered ? 0.86 : 1}]}>
          <Text style={[s.small, {color: c.text, fontWeight: '600'}]}>{all ? 'Clear all' : 'Select all'}</Text>
        </Pressable>
      </View>
      <View style={[s.section, { borderColor: c.line, borderRadius: c.radius + 5, backgroundColor: c.surface }]}>
        {options.map(item => {
          const checked = value.includes(item)
          return (
            <Pressable key={item} role="checkbox" {...spaceKey} aria-checked={checked} accessibilityLabel={item} onPress={() => toggle(item)}
              style={({ pressed, hovered }: TouchState) => [s.choice, {gap: 11, borderRadius: c.radius, backgroundColor: pressed || hovered ? c.soft : 'transparent' }]}>
              <View style={[s.ink, {backgroundColor: checked ? c.accent : c.surface,
                borderColor: checked ? c.accent : c.input, borderRadius: Math.min(11, c.radius / 2)}]}>
                {checked && <View style={[s.chipTick, {borderColor: foreground(c.accent)}]} />}
              </View>
              <Text style={[s.value, {color: c.text}]}>{item}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [channels, setChannels] = useState(['Email'])
  return (
    <CheckboxGroup {...theme} label="Updates" value={channels} onChange={setChannels}
      options={['Email', 'SMS', 'Push notifications']} />
  )
}

const s = StyleSheet.create({
  root: { width: '100%', maxWidth: 286, gap: 8, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  fill: { flex: 1, minWidth: 0 },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  value: { fontSize: 15, fontWeight: '500', letterSpacing: -0.25, flexShrink: 1 },
  small: { fontSize: 13, lineHeight: 18, flexShrink: 1 },
  tiny: { fontSize: 12, fontWeight: '500', letterSpacing: -0.15, flexShrink: 1 },
  digits: { fontVariant: ['tabular-nums'] },
  choice: { minHeight: 44, paddingVertical: 8, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 7 },
  section: { padding: 5, gap: 2, borderWidth: 1, width: '100%', maxWidth: 312, alignSelf: 'center' },
  ink: { width: 22, height: 22, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  chipTick: { width: 6, height: 11, borderRightWidth: 2, borderBottomWidth: 2, transform: [{rotate:'45deg'}], marginBottom: 3 },
})
