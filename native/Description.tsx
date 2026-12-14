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
// https://riffui.com/components/description/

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

export type DescriptionProps = Theme & {
  children: string
  nativeID?: string
}

export function Description({ children, nativeID, ...theme }: DescriptionProps) {
  const c = palette(theme)
  return (
    <View style={[s.row, { gap: 8, paddingVertical: 6 }]}>
      <View aria-hidden style={[s.mark, { backgroundColor: c.soft, borderRadius: c.radius }]}>
        <View style={[s.dot, { backgroundColor: c.accent }]} />
      </View>
      <Text nativeID={nativeID} style={[s.small, { color: c.muted }]}>{children}</Text>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [focused, focus] = useState(false)
  const c = palette(theme)
  const [handle, edit] = useState('mayalee')
  return (
    <View style={{ width: '100%', maxWidth: 272 }}>
      <TextInput
        onFocus={() => focus(true)} onBlur={() => focus(false)}
        accessibilityLabel="Profile name"
        autoCapitalize="none"
        value={handle}
        onChangeText={edit}
        maxLength={24}
        style={{ boxShadow: focused ? '0 0 0 3px ' + c.text + '1c' : undefined, outlineStyle: 'solid', outlineWidth: 0, outlineColor: 'transparent',
          backgroundColor: c.surface, color: c.text, fontSize: 16,
          padding: 13, borderRadius: c.radius, borderWidth: 1, borderColor: focused ? c.focus : c.input }}
      />
      <Description {...theme}>{String(24 - handle.length) + ' characters left'}</Description>
    </View>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  small: { fontSize: 13, lineHeight: 18, flexShrink: 1 },
  dot: { width: 6, height: 6, borderRadius: 4 },
  mark: { width: 19, height: 19, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
})
