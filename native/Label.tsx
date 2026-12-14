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
// https://riffui.com/components/label/

import { useRef, useState } from 'react'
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

export type LabelProps = Theme & {
  children: string
  required?: boolean
  onPress?: () => void
  nativeID?: string
}

export function Label({ children, required = false, onPress, nativeID, ...theme }: LabelProps) {
  const c = palette(theme)
  const body = (
    <View nativeID={nativeID} style={[s.row, { gap: 8 }]}>
      <Text style={[s.label, { color: c.text }]}>{children}</Text>
      {required && (
        <View style={[s.row, { gap: 5, paddingVertical: 4, paddingHorizontal: 8,
          backgroundColor: c.soft, borderRadius: c.radius }]}>
          <View style={[s.dot, { backgroundColor: c.accent }]} />
          <Text style={[s.tiny, { color: c.muted }]}>Required</Text>
        </View>
      )}
    </View>
  )
  if (!onPress) return body
  return (
    <Pressable
      role="button" onPress={onPress}
      style={({ pressed, hovered }: TouchState) => ({ borderRadius: c.radius, outlineColor: c.text,
        backgroundColor: pressed || hovered ? c.text + '0a' : 'transparent', minHeight: 44, justifyContent: 'center' })}
    >
      {body}
    </Pressable>
  )
}

export function Example(theme: Theme = {}) {
  const c = palette(theme)
  const input = useRef<TextInput>(null)
  const [focused, focus] = useState(false)
  return (
    <View style={{ width: '100%', maxWidth: 272 }}>
      <Label {...theme} required onPress={() => input.current?.focus()}>Full name</Label>
      <TextInput
        ref={input}
        accessibilityLabel="Full name, required"
        placeholder="Alex Kim"
        placeholderTextColor={c.muted}
        onFocus={() => focus(true)}
        onBlur={() => focus(false)}
        style={{ boxShadow: focused ? '0 0 0 3px ' + c.text + '1c' : undefined, outlineStyle: 'solid', outlineWidth: 0, outlineColor: 'transparent',
          padding: 13, fontSize: 16, color: c.text, backgroundColor: c.surface,
          borderRadius: c.radius, borderWidth: 1.5, borderColor: focused ? c.focus : c.input }}
      />
    </View>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  tiny: { fontSize: 12, fontWeight: '500', letterSpacing: -0.15, flexShrink: 1 },
  dot: { width: 6, height: 6, borderRadius: 4 },
})
