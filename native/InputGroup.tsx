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
// https://riffui.com/components/input-group/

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

export type InputGroupProps = Theme & {
  label: string
  value: string
  onChange: (text: string) => void
  prefix?: string
  suffix?: string
  placeholder?: string
}

export function InputGroup({ label, value, onChange, prefix, suffix, placeholder, ...theme }: InputGroupProps) {
  const c = palette(theme)
  const [focused, focus] = useState(false)
  function addon(text: string) {
    return (
      <View style={[s.addon, { backgroundColor: c.soft }]}>
        <Text style={[s.small, { color: c.muted }]}>{text}</Text>
      </View>
    )
  }
  return (
    <View style={s.root}>
      <Text style={[s.label, { color: c.text }]}>{label}</Text>
      <View style={[s.inputRow, {
        boxShadow: focused ? '0 0 0 3px ' + c.text + '1c' : undefined,
        borderRadius: c.radius, borderColor: focused ? c.focus : c.input,
        backgroundColor: c.surface, overflow: 'hidden',
      }]}>
        {prefix ? addon(prefix) : null}
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChange}
          onFocus={() => focus(true)}
          onBlur={() => focus(false)}
          placeholder={placeholder}
          placeholderTextColor={c.muted}
          autoCorrect={false}
          autoCapitalize="none"
          selectionColor={c.accent}
          style={[s.input, { outlineStyle: 'solid', outlineWidth: 0, outlineColor: 'transparent', color: c.text }]}
        />
        {suffix ? addon(suffix) : null}
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [slug, edit] = useState('studio')
  return (
    <InputGroup
      {...theme}
      label="Workspace URL"
      value={slug}
      onChange={edit}
      prefix="https://"
      suffix=".app"
    />
  )
}

const s = StyleSheet.create({
  root: { width: '100%', maxWidth: 286, gap: 8, alignSelf: 'center' },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  small: { fontSize: 13, lineHeight: 18, flexShrink: 1 },
  inputRow: { minHeight: 50, borderWidth: 1, flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, minWidth: 0, minHeight: 48, paddingVertical: 10, paddingHorizontal: 12, fontSize: 16 },
  addon: { paddingHorizontal: 10, justifyContent: 'center', alignSelf: 'stretch' },
})
