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
// https://riffui.com/components/number-pad/

import { useState } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native'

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

export type NumberPadProps = Theme & {
  label: string
  value: string
  onChange: (digits: string) => void
  maxLength?: number
}

export function NumberPad({ label, value, onChange, maxLength = 8, ...theme }: NumberPadProps) {
  const c = palette(theme)
  const digits = value.replace(/\D/g, '').slice(0, maxLength)
  const [focused, focus] = useState(false)
  const rows = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['Clear', '0', 'Delete']]
  function press(key: string) {
    if (key === 'Clear') onChange('')
    else if (key === 'Delete') onChange(digits.slice(0, -1))
    else if (digits.length < maxLength) onChange(digits + key)
  }
  return (
    <View style={[s.card, {
      maxWidth: 274, borderColor: c.line, borderRadius: c.radius + 6, backgroundColor: c.surface, gap: 5,
    }]}>
      <View style={s.between}>
        <Text style={[s.label, { color: c.muted }]}>{label}</Text>
        <View style={[s.row, {gap: 5}]}>
          <View style={{width: 6, height: 6, borderRadius: 3, backgroundColor: c.accent}} />
          <Text style={[s.digits, {color: c.muted, fontSize: 12}]}>{digits.length} / {maxLength}</Text>
        </View>
      </View>
      <TextInput
        accessibilityLabel={label}
        value={digits}
        onChangeText={next => onChange(next.replace(/\D/g, '').slice(0, maxLength))}
        onFocus={() => focus(true)} onBlur={() => focus(false)}
        placeholder="0" placeholderTextColor={c.muted}
        inputMode="numeric" showSoftInputOnFocus={false}
        style={[s.display, s.digits, { boxShadow: focused ? '0 0 0 3px ' + c.text + '1c' : undefined, outlineStyle: 'solid', outlineWidth: 0, outlineColor: 'transparent',
          borderRadius: c.radius, color: c.text, borderColor: focused ? c.focus : c.line }]}
      />
      {rows.map(row => (
        <View key={row[0]} style={[s.row, { gap: 5 }]}>
          {row.map(key => {
            const digit = key.length === 1
            return (
              <Pressable
                disabled={digit ? digits.length >= maxLength : !digits.length}
                key={key} role="button"  accessibilityLabel={key}
                onPress={() => press(key)}
                style={({ pressed, hovered }: TouchState) => [s.key, {
                  borderRadius: Math.min(20, c.radius),
                  opacity: (digit ? digits.length >= maxLength : !digits.length) ? 0.45 : 1,
                  backgroundColor: pressed || hovered ? c.line : digit ? c.soft : 'transparent',
                }]}
              >
                <Text style={[s.digits, {
                  color: digit ? c.text : c.muted, fontWeight: '600', fontSize: digit ? 19 : 13,
                }]}>{key}</Text>
              </Pressable>
            )
          })}
        </View>
      ))}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [number, edit] = useState('840')
  return <NumberPad {...theme} label="Order number" value={number} onChange={edit} />
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 312, borderWidth: 1, padding: 12, gap: 10, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  digits: { fontVariant: ['tabular-nums'] },
  display: { fontSize: 24, fontWeight: '600', letterSpacing: 1, textAlign: 'right', minHeight: 44, paddingVertical: 6, borderWidth: 1, marginBottom: 4, paddingHorizontal: 10 },
  key: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 44 },
})
