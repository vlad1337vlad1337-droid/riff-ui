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

// Category: AI
// https://riffui.com/components/prompt-suggestion/

import * as React from 'react'
import { Pressable, StyleSheet, Text, View, TextInput } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

// Preserve the chosen hue while keeping small marks distinct from their background.
function markColor(hex: string, dark: boolean) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex
  const rgb = [1, 3, 5].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  const y = 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!
  const limit = dark ? 0.23 : 0.25
  if (dark ? y >= limit : y <= limit) return hex
  return '#' + rgb.map(c => {
    const v = dark ? c + (1 - c) * (limit - y) / (1 - y) : c * limit / y
    const srgb = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055
    return Math.round(255 * srgb).toString(16).padStart(2, '0')
  }).join('')
}

function colors({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent: markColor(accent, dark), radius, dark,
    ink: dark ? '#fafafa' : '#171717',
    muted: dark ? '#bcbcbc' : '#636367',
    surface: dark ? '#202020' : '#fff',
    soft: dark ? '#363639' : '#f1f1f3',
    line: dark ? '#424245' : '#e5e5e7',
  }
}

export type PromptSuggestionProps = Theme & {
  suggestions: readonly string[]
  onSelect: (text: string) => void
  label?: string
}

export function PromptSuggestion({ suggestions, onSelect, label = 'Prompt starters', ...theme }: PromptSuggestionProps) {
  const c = colors(theme)
  return (
    <View role="group" accessibilityLabel={label} style={styles.group}>
      {suggestions.map(text => (
        <Pressable
          key={text} role="button" onPress={() => onSelect(text)}
          style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.choice, {
            borderColor: hovered ? c.muted : c.line, borderRadius: c.radius, backgroundColor: pressed ? c.soft : c.surface,
            outlineColor: c.ink,
          }]}
        >
          <Text style={{ flex: 1, fontSize: 14, letterSpacing: -0.2, fontWeight: '500', color: c.ink }}>{text}</Text>
          <View aria-hidden style={styles.icon}>
            <View style={[styles.line, { backgroundColor: c.accent }]} />
            <View style={[styles.tip, { borderColor: c.accent }]} />
          </View>
        </Pressable>
      ))}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [draft, write] = React.useState('')
  const field = React.useRef<TextInput>(null)
  const [focused, focus] = React.useState(false)
  return (
    <View style={styles.example}>
      <PromptSuggestion {...theme}
        suggestions={['Summarize this file', 'List action items', 'Draft a reply']}
        onSelect={text => { write(text); field.current?.focus() }} />
      <TextInput
        ref={field} accessibilityLabel="Edit your draft" placeholder="Write a prompt"
        placeholderTextColor={c.muted} multiline value={draft} onChangeText={write}
        onFocus={() => focus(true)} onBlur={() => focus(false)} underlineColorAndroid="transparent"
        style={[styles.input, {
          color: c.ink, borderRadius: c.radius, backgroundColor: c.surface, outlineWidth: 0,
          borderColor: focused ? c.ink : c.muted, boxShadow: focused ? (theme.dark ? '0 0 0 3px rgba(255,255,255,0.17)' : '0 0 0 3px rgba(22,22,25,0.10)') : 'none',
        }]}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  group: { width: '100%', gap: 7 },
  example: { width: '100%', maxWidth: 286, gap: 14 },
  choice: { flexDirection: 'row', alignItems: 'center', minHeight: 47, paddingHorizontal: 15, paddingVertical: 9, borderWidth: 1, gap: 10 },
  icon: { width: 17, height: 17, justifyContent: 'center', transform: [{ rotate: '-45deg' }] },
  line: { width: 15, height: 1.8, borderRadius: 1 },
  tip: { position: 'absolute', right: 2, width: 9, height: 9, borderTopWidth: 1.8, borderRightWidth: 1.8, transform: [{ rotate: '45deg' }] },
  input: { minHeight: 61, fontSize: 16, paddingHorizontal: 14, paddingVertical: 11, borderWidth: 1, textAlignVertical: 'top' },
})
