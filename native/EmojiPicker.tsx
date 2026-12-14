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
// https://riffui.com/components/emoji-picker/

import * as React from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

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

export type EmojiPickerProps = Theme & {
  groups: readonly { label: string; emoji: readonly string[] }[]
  value: string
  onChange: (emoji: string) => void
}

export function EmojiPicker({ groups, value, onChange, ...theme }: EmojiPickerProps) {
  const c = colors(theme)
  const [index, select] = React.useState(0)
  const current = groups[index] ?? groups[0]
  if (!current) return null
  return (
    <View style={[s.card, { borderRadius: c.radius, borderColor: c.line, backgroundColor: c.surface, padding: 8 }]}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {groups.map((group, i) => (
          <Pressable key={group.label} role="button" aria-pressed={group === current} onPress={() => select(i)}
            style={({ pressed, hovered }: TouchState) => [s.target, { paddingHorizontal: 9, borderRadius: c.radius * 0.65,
              outlineColor: c.ink, outlineOffset: -2, backgroundColor: pressed || hovered ? c.soft : 'transparent' }]}>
            <Text style={[s.small, { color: group === current ? c.ink : c.muted }]}>{group.label}</Text>
            {group === current && <View style={{ width: 14, height: 3, borderRadius: 2, position: 'absolute', bottom: 3, backgroundColor: c.accent }} />}
          </Pressable>
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
        {current.emoji.map(symbol => (
          <Pressable key={symbol} role="button" accessibilityLabel={symbol} aria-pressed={value === symbol}
            onPress={() => onChange(symbol)} style={({ pressed, hovered }: TouchState) => [s.target, {
              width: '25%', outlineColor: c.ink, outlineOffset: -3, borderRadius: c.radius * 0.65, backgroundColor: pressed || hovered || value === symbol ? c.soft : 'transparent',
              borderColor: value === symbol ? c.accent : 'transparent', borderWidth: 1.5,
            }]}>
            <Text style={{ fontSize: 24, color: c.ink }}>{symbol}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [emoji, pick] = React.useState('😎')
  return (
    <View style={{ width: '100%', maxWidth: 248, gap: 12 }}>
      <Text style={[s.title, { color: c.ink }]} accessibilityLiveRegion="polite">My status {emoji}</Text>
      <EmojiPicker {...theme} value={emoji} onChange={pick} groups={[
        { label: 'Faces', emoji: ['😊', '😎', '🥹', '🤩', '😂', '🥳', '🫠', '😴'] },
        { label: 'Nature', emoji: ['☀️', '🌙', '🌊', '🌱', '🌸', '🍄', '🐳', '🐝'] },
        { label: 'Objects', emoji: ['🎧', '🎤', '🎬', '🚲', '🎹', '📷', '🧩', '💡'] },
      ]} />
    </View>
  )
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 306, borderWidth: 1, overflow: 'hidden' },
  title: { fontSize: 17, lineHeight: 22, letterSpacing: -0.5, fontWeight: '700' },
  small: { fontSize: 12, lineHeight: 17, fontWeight: '500' },
  target: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
})
