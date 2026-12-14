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
// https://riffui.com/components/text-area/

import { useState } from 'react'
import { StyleSheet, Text, TextInput, View } from 'react-native'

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

export type TextAreaProps = Theme & {
  label: string
  value: string
  onChange: (text: string) => void
  placeholder?: string
  maxLength?: number
}

export function TextArea({ label, value, onChange, placeholder, maxLength = 240, ...theme }: TextAreaProps) {
  const c = palette(theme)
  const [focused, focus] = useState(false)
  const limit = Math.max(1, maxLength)
  return (
    <View style={s.root}>
      <View style={s.between}>
        <Text style={[s.label, { color: c.text }]}>{label}</Text>
        <Text style={[s.tiny, s.digits, { color: c.muted }]}>{value.length} / {limit}</Text>
      </View>
      <View style={{
        borderWidth: 1, borderRadius: c.radius, backgroundColor: c.surface,
        boxShadow: focused ? '0 0 0 3px ' + c.text + '1c' : undefined,
        borderColor: focused ? c.focus : c.input, overflow: 'hidden',
      }}>
        <TextInput
          accessibilityLabel={label}
          value={value} onChangeText={onChange}
          onFocus={() => focus(true)} onBlur={() => focus(false)}
          multiline maxLength={limit}
          placeholder={placeholder}
          placeholderTextColor={c.muted}
          selectionColor={c.accent}
          style={[s.area, { outlineStyle: 'solid', outlineWidth: 0, outlineColor: 'transparent', color: c.text }]}
        />
        <View style={[s.track, { backgroundColor: c.soft }]}>
          <View style={{ backgroundColor: c.accent, height: 3, borderRadius: 3,
            width: (Math.min(100, value.length / limit * 100) + '%') as `${number}%` }} />
        </View>
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [bio, edit] = useState('Designer in Lisbon. I make tiny tools for creative teams.')
  return <TextArea {...theme} label="About me" value={bio} maxLength={140} onChange={edit} />
}

const s = StyleSheet.create({
  root: { width: '100%', maxWidth: 286, gap: 8, alignSelf: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  tiny: { fontSize: 12, fontWeight: '500', letterSpacing: -0.15, flexShrink: 1 },
  digits: { fontVariant: ['tabular-nums'] },
  area: { height: 110, textAlignVertical: 'top', padding: 13, fontSize: 16, lineHeight: 22 },
  track: { height: 3, margin: 12, marginTop: 0, borderRadius: 3 },
})
