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
// https://riffui.com/components/native-select/

import * as Native from 'react-native'
import { useEffect, useState, createElement } from 'react'
import { Modal, AccessibilityInfo, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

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

function Options({ options, value, onChange, ...theme }: Theme & {
  options: readonly string[]; value: string; onChange: (choice: string) => void
}) {
  const c = palette(theme)
  return (
    <ScrollView style={{ maxHeight: 208 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
      {options.map(item => (
        <Pressable key={item} role="button" aria-pressed={item === value} onPress={() => onChange(item)}
          style={({ pressed, hovered }: TouchState) => [s.choice, { borderRadius: c.radius, backgroundColor: pressed || hovered || item === value ? c.soft : 'transparent' }]}>
          <Text style={[s.value, s.fill, { color: c.text }]}>{item}</Text>
          {item === value && <View style={[s.tick, {borderColor: indicatorColor(c.accent, c.dark)}]} />}
        </Pressable>
      ))}
    </ScrollView>
  )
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

export type NativeSelectProps = Theme & {
  label: string
  options: readonly string[]
  value: string
  onChange: (choice: string) => void
}

export function NativeSelect({ label, value, options, onChange, ...theme }: NativeSelectProps) {
  const c = palette(theme)
  const [open, toggle] = useState(false)
  const reduced = useReducedMotion()
  function pick() {
    if (Platform.OS !== 'ios') return toggle(true)
    // React Native Web does not export the iOS-only action sheet.
    const sheet = Reflect.get(Native, 'ActionSheetIOS') as typeof Native.ActionSheetIOS | undefined
    if (!sheet) return toggle(true)
    sheet.showActionSheetWithOptions({
      title: label, options: [...options, 'Cancel'], cancelButtonIndex: options.length,
      userInterfaceStyle: c.dark ? 'dark' : 'light',
    }, i => { if (i >= 0 && i < options.length) onChange(options[i]) })
  }
  return (
    <View style={s.root}>
      <Text style={[s.label, {color: c.text}]}>{label}</Text>
      {Platform.OS === 'web' ? (
        <View style={{ justifyContent: 'center' }}>
          {createElement('select', {
            'aria-label': label, value, disabled: !options.length,
            onChange: (e: { currentTarget: {value: string} }) => onChange(e.currentTarget.value),
            style: { appearance: 'none', WebkitAppearance: 'none', boxSizing: 'border-box',
              background: c.surface, color: c.text, width: '100%', minHeight: 50, cursor: 'pointer',
              border: '1px solid ' + c.input, borderRadius: c.radius, padding: '0 46px 0 14px',
              fontFamily: 'system-ui, sans-serif',
              fontSize: 16, colorScheme: c.dark ? 'dark' : 'light', outlineColor: c.focus },
          }, options.map(item => createElement('option', { key: item, value: item }, item)))}
          <View aria-hidden style={[s.arrow, {
            position: 'absolute', right: 18, marginTop: -4, pointerEvents: 'none',
            borderColor: indicatorColor(c.accent, c.dark), transform: [{rotate: '135deg'}],
          }]} />
        </View>
      ) : (
        <>
          <Pressable role="button" accessibilityLabel={label + ' ' + value} disabled={!options.length} onPress={pick}
            style={[s.inputRow, {paddingHorizontal: 14, backgroundColor: c.surface, borderColor: c.input, borderRadius: c.radius}]}>
            <Text style={[s.value, s.fill, {color: c.text}]}>{value}</Text>
            <View style={[s.arrow, {borderColor: indicatorColor(c.accent, c.dark), transform: [{rotate: '135deg'}]}]} />
          </Pressable>
          <Modal transparent visible={open} onRequestClose={() => toggle(false)} animationType={reduced ? 'none' : 'fade'}>
            <View style={[s.fill, s.center, {padding: 20, backgroundColor: '#0007'}]}>
              <Pressable accessible={false} style={StyleSheet.absoluteFillObject} onPress={() => toggle(false)} />
              <View accessibilityViewIsModal style={[s.card, {backgroundColor: c.surface, borderColor: c.line, borderRadius: c.radius + 4}]}>
                <Text role="heading" aria-level={2} style={[s.title, {color: c.text}]}>{label}</Text>
                <Options {...theme} value={value} options={options} onChange={next => { onChange(next); toggle(false) }} />
                <Pressable role="button" onPress={() => toggle(false)} style={[s.action, {backgroundColor: c.soft, borderRadius: c.radius}]}>
                  <Text style={[s.label, {color: c.text}]}>Cancel</Text>
                </Pressable>
              </View>
            </View>
          </Modal>
        </>
      )}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [language, setLanguage] = useState('English')
  return (
    <NativeSelect {...theme} label="Language" value={language} onChange={setLanguage}
      options={['English', 'Español', 'Français', '日本語', 'Türkçe']} />
  )
}

const s = StyleSheet.create({
  root: { width: '100%', maxWidth: 286, gap: 8, alignSelf: 'center' },
  card: { width: '100%', maxWidth: 312, borderWidth: 1, padding: 12, gap: 10, alignSelf: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  fill: { flex: 1, minWidth: 0 },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  value: { fontSize: 15, fontWeight: '500', letterSpacing: -0.25, flexShrink: 1 },
  title: { fontSize: 17, fontWeight: '600', letterSpacing: -0.45, flexShrink: 1 },
  inputRow: { minHeight: 50, borderWidth: 1, flexDirection: 'row', alignItems: 'center' },
  choice: { minHeight: 44, paddingVertical: 8, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 7 },
  tick: { width: 7, height: 13, borderRightWidth: 2, borderBottomWidth: 2, transform: [{ rotate: '45deg' }], marginBottom: 3, marginRight: 5 },
  arrow: { width: 8, height: 8, borderTopWidth: 2, borderRightWidth: 2, borderRadius: 1 },
  action: { paddingVertical: 9, paddingHorizontal: 12, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
})
