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
// https://riffui.com/components/input/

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

export type InputProps = Theme & {
  label: string
  value: string
  onChange: (text: string) => void
  placeholder?: string
  password?: boolean
  editable?: boolean
}

export function Input({ label, value, onChange, placeholder, password = false, editable = true, ...theme }: InputProps) {
  const c = palette(theme)
  const [visible, setVisible] = useState(false)
  const [focused, focus] = useState(false)
  return (
    <View style={s.root}>
      <Text style={[s.label, { color: c.text }]}>{label}</Text>
      <View style={[s.inputRow, {
        boxShadow: focused ? '0 0 0 3px ' + c.text + '1c' : undefined,
        borderColor: focused ? c.focus : c.input, borderRadius: c.radius, backgroundColor: c.surface,
      }]}>
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChange}
          onFocus={() => focus(true)}
          onBlur={() => focus(false)}
          placeholder={placeholder}
          placeholderTextColor={c.muted}
          secureTextEntry={password && !visible}
          autoCapitalize={password ? 'none' : 'sentences'}
          autoCorrect={!password}
          editable={editable}
          selectionColor={c.accent}
          style={[s.input, { outlineStyle: 'solid', outlineWidth: 0, outlineColor: 'transparent', color: c.text }]}
        />
        {password && (
          <Pressable
            role="button"
            accessibilityLabel={visible ? 'Hide password' : 'Show password'}
            aria-pressed={visible}
            onPress={() => setVisible(v => !v)}
            style={({ pressed, hovered }: TouchState) => [s.iconButton, { opacity: pressed ? 0.6 : hovered ? 0.86 : 1 }]}
          >
            <View style={[s.eye, { borderColor: c.muted }]}>
              <View style={[s.dot, { backgroundColor: c.muted }]} />
            </View>
            {!visible && <View style={[s.slash, { backgroundColor: c.muted }]} />}
          </Pressable>
        )}
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [password, edit] = useState('sample123')
  return <Input {...theme} label="Password" value={password} onChange={edit} password />
}

const s = StyleSheet.create({
  root: { width: '100%', maxWidth: 286, gap: 8, alignSelf: 'center' },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  inputRow: { minHeight: 50, borderWidth: 1, flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, minWidth: 0, minHeight: 48, paddingVertical: 10, paddingHorizontal: 12, fontSize: 16 },
  iconButton: { width: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  dot: { width: 6, height: 6, borderRadius: 4 },
  eye: { width: 20, height: 14, borderRadius: 9, borderWidth: 1.7, justifyContent: 'center', alignItems: 'center' },
  slash: { position: 'absolute', width: 23, height: 1.8, borderRadius: 1, transform: [{ rotate: '45deg' }] },
})
