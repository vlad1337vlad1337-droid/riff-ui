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

// Category: Actions
// https://riffui.com/components/command/

import * as React from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View, TextInput, Platform, type TextStyle } from 'react-native'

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

export type CommandProps = Theme & {
  items: readonly { label: string; keywords?: string; run: () => void }[]
  placeholder?: string
}

export function Command({ items, placeholder = 'Find a command', ...theme }: CommandProps) {
  const c = colors(theme)
  const [query, search] = React.useState('')
  const field = React.useRef<TextInput>(null)
  const list = React.useRef<ScrollView>(null)
  const [focused, focus] = React.useState(false)
  const [cursor, setCursor] = React.useState(0)
  const terms = query.toLowerCase().trim().split(/\s+/)
  const results = items.filter(item => {
    const words = (item.label + ' ' + (item.keywords || '')).toLowerCase()
    return terms.every(term => words.includes(term))
  })
  const highlighted = Math.min(cursor, Math.max(0, results.length - 1))
  const keyboard = Platform.OS === 'web' ? {
    onKeyPress(e: { nativeEvent: { key: string }; preventDefault(): void }) {
      const { key } = e.nativeEvent
      if (key === 'Escape') { search(''); field.current?.blur() }
      if (!results.length || (key !== 'ArrowDown' && key !== 'ArrowUp')) return
      e.preventDefault()
      const next = (highlighted + (key === 'ArrowDown' ? 1 : -1) + results.length) % results.length
      setCursor(next)
      list.current?.scrollTo({ y: Math.max(0, next - 1) * 44, animated: false })
    },
  } : {}
  function choose(item: CommandProps['items'][number]) {
    search('')
    setCursor(0)
    field.current?.blur()
    item.run()
  }
  return (
    <View style={[s.card, { borderColor: focused ? c.ink : c.line, borderRadius: c.radius, backgroundColor: c.surface,
      boxShadow: focused ? '0 0 0 3px ' + (c.dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)') : 'none' }]}>
      <View style={[s.item, { paddingHorizontal: 14, gap: 12 }]}>
        <View aria-hidden style={{ width: 18, height: 18 }}>
          <View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: c.muted }} />
          <View style={{ position: 'absolute', top: 13, left: 11, width: 7, height: 2, backgroundColor: c.muted, transform: [{ rotate: '45deg' }] }} />
        </View>
        <TextInput {...keyboard} ref={field} onFocus={() => focus(true)} onBlur={() => focus(false)} accessibilityLabel={placeholder} placeholder={placeholder}
          placeholderTextColor={c.muted} returnKeyType="go" autoCorrect={false} autoCapitalize="none"
          value={query} onChangeText={text => { search(text); setCursor(0); list.current?.scrollTo({ y: 0, animated: false }) }}
          onSubmitEditing={() => results[highlighted] && choose(results[highlighted])}
          style={{ color: c.ink, fontSize: 16, flex: 1, minHeight: 36, paddingHorizontal: 3,
            ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}) } as TextStyle} />
      </View>
      <View style={[s.line, { backgroundColor: c.line }]} />
      <ScrollView ref={list} keyboardShouldPersistTaps="handled" style={{ height: Math.min(148, items.length * 44 + 12), minHeight: 58 }} contentContainerStyle={{ padding: 6 }}>
        {!results.length && <Text accessibilityLiveRegion="polite" style={[s.body, { color: c.muted, padding: 12 }]}>No matching commands</Text>}
        {results.map((item, index) => (
          <Pressable key={item.label} role="button" onHoverIn={() => setCursor(index)} onPress={() => choose(item)}
            style={({ pressed }) => [s.item, { borderRadius: c.radius * 0.6, backgroundColor: pressed || index === highlighted ? c.soft : 'transparent' }]}>
            <View style={[s.dot, { backgroundColor: index === highlighted ? c.accent : c.muted, width: 6, height: 6 }]} />
            <Text style={[s.label, { flex: 1, color: c.ink }]}>{item.label}</Text>
            <View style={[s.chevron, { borderColor: c.muted }]} />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [size, setSize] = React.useState(100)
  return (
    <View style={{ width: '100%', maxWidth: 290, gap: 9 }}>
      <Text accessibilityLiveRegion="polite" style={[s.label, { color: c.ink }]}>Canvas · {size}%</Text>
      <Command {...theme} items={[
        { label: 'Zoom in', keywords: 'enlarge', run: () => setSize(Math.min(size + 10, 300)) },
        { label: 'Zoom out', keywords: 'shrink', run: () => setSize(Math.max(size - 10, 10)) },
        { label: 'Reset view', keywords: 'actual size', run: () => setSize(100) },
      ]} />
    </View>
  )
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 306, borderWidth: 1, overflow: 'hidden' },
  label: { fontSize: 14, lineHeight: 19, letterSpacing: -0.15, fontWeight: '600' },
  body: { fontSize: 14, lineHeight: 21 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  item: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 10, paddingVertical: 6 },
  chevron: { width: 8, height: 8, borderRightWidth: 2, borderBottomWidth: 2, transform: [{ rotate: '-45deg' }] },
  line: { height: 1, alignSelf: 'stretch' },
})
