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
// https://riffui.com/components/toggle-button-group/

import * as React from 'react'
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native'

type TouchState = { pressed: boolean; hovered?: boolean }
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

export type ToggleButtonGroupProps = Theme & {
  label: string
  options: readonly { id: string; label: string; icon?: React.ReactNode }[]
  value: readonly string[]
  onChange: (value: string[]) => void
  single?: boolean
}

export function ToggleButtonGroup({
  label, options, value, onChange, single = false, ...theme
}: ToggleButtonGroupProps) {
  const c = colors(theme)
  return (
    <View role="group" accessibilityLabel={label} style={[styles.group, {
      backgroundColor: c.surface, borderRadius: c.radius, borderColor: c.line,
    }]}>
      {options.map(option => {
        const selected = value.includes(option.id)
        return (
          <Pressable
            key={option.id} role="button" accessibilityLabel={option.label}
            accessibilityState={{ selected }}
            {...(Platform.OS === 'web' ? { 'aria-pressed': selected } : {})}
            onPress={() => onChange(selected
              ? value.filter(id => id !== option.id)
              : single ? [option.id] : [...value, option.id])}
            style={({ pressed, hovered }: TouchState) => [styles.item, {
              borderRadius: Math.max(0, c.radius - 4), outlineColor: c.ink,
              backgroundColor: pressed || hovered ? c.soft : 'transparent',
            }]}
          >
            {selected && <View style={[StyleSheet.absoluteFill, {
              backgroundColor: c.accent, opacity: c.dark ? 0.3 : 0.16,
            }]} />}
            {option.icon ?? <Text style={{ color: c.ink, fontSize: 14, fontWeight: selected ? '700' : '500' }}>{option.label}</Text>}
            {selected && <View aria-hidden style={[styles.marker, { backgroundColor: c.accent }]} />}
          </Pressable>
        )
      })}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [value, set] = React.useState(['bold'])
  const options = ['Bold', 'Italic', 'Underline'].map((label, index) => ({
    id: label.toLowerCase(), label,
    icon: <Text style={[styles.letter, {
      color: c.ink, fontWeight: index === 0 ? '800' : '500',
      fontStyle: index === 1 ? 'italic' : 'normal', textDecorationLine: index === 2 ? 'underline' : 'none',
    }]}>{label.charAt(0)}</Text>,
  }))
  return (
    <View style={{ width: '100%', alignItems: 'center', gap: 18 }}>
      <Text style={{
        fontSize: 24, letterSpacing: -0.9, color: c.ink, fontWeight: value.includes('bold') ? '700' : '400',
        fontStyle: value.includes('italic') ? 'italic' : 'normal',
        textDecorationLine: value.includes('underline') ? 'underline' : 'none',
      }}>Hello, Riff</Text>
      <ToggleButtonGroup {...theme} label="Text style" options={options} value={value} onChange={set} />
    </View>
  )
}

const styles = StyleSheet.create({
  group: { flexDirection: 'row', width: '100%', maxWidth: 230, borderWidth: 1, flexWrap: 'wrap', padding: 4, gap: 3 },
  item: { flexGrow: 1, minWidth: 44, minHeight: 46, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8, overflow: 'hidden' },
  letter: { fontSize: 18 },
  marker: { position: 'absolute', bottom: 4, width: 14, height: 2, borderRadius: 1 },
})
