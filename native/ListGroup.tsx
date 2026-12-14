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

// Category: Navigation
// https://riffui.com/components/list-group/

import * as React from 'react'
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native'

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

function inkOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? '#000' : '#fff'
}

export type ListGroupProps = Theme & {
  label: string
  items: readonly { id: string; title: string; subtitle?: string; value?: string }[]
  onSelect: (id: string) => void
}

export function ListGroup({ label, items, onSelect, ...theme }: ListGroupProps) {
  const c = colors(theme)
  return (
    <View role="group" accessibilityLabel={label} style={[styles.group, {
      borderRadius: c.radius, backgroundColor: c.surface, borderColor: c.line,
    }]}>
      {items.map((item, index) => (
        <Pressable
          key={item.id} role="button" onPress={() => onSelect(item.id)}
          accessibilityLabel={Platform.OS === 'web' ? undefined : [item.title, item.subtitle, item.value].filter(Boolean).join(', ')}
          style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.row, {
            borderTopWidth: index === 0 ? 0 : 1, borderColor: c.line,
            backgroundColor: pressed || hovered ? c.soft : 'transparent', outlineColor: c.ink, outlineOffset: -3,
          }]}
        >
          <View aria-hidden style={[styles.marker, { backgroundColor: index === 0 ? c.accent : c.soft, borderRadius: c.radius * 0.65 }]}>
            <View style={[styles.tab, { backgroundColor: index === 0 ? inkOn(c.accent) : c.ink }]} />
            <View style={[styles.folder, { backgroundColor: index === 0 ? inkOn(c.accent) : c.ink }]} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.title, { color: c.ink }]}>{item.title}</Text>
            {item.subtitle && <Text style={{ fontSize: 12, color: c.muted }}>{item.subtitle}</Text>}
          </View>
          {item.value && <Text style={{ fontSize: 13, color: c.muted, flexShrink: 1 }}>{item.value}</Text>}
          <View style={[styles.arrow, { borderColor: c.muted }]} />
        </Pressable>
      ))}
    </View>
  )
}

const folders = [
  { id: 'inbox', title: 'Inbox', messages: ['A new invite', 'First draft', 'Rehearsal'] },
  { id: 'drafts', title: 'Drafts', messages: ['Launch notes'] },
  { id: 'archive', title: 'Archive', messages: ['June plans', 'Studio receipt'] },
]

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [id, open] = React.useState('')
  const folder = folders.find(item => item.id === id)
  if (!folder) return <ListGroup {...theme} label="Folders" onSelect={open}
    items={folders.map(f => ({ ...f, value: String(f.messages.length) }))} />
  return (
    <View style={[styles.group, { borderRadius: c.radius, backgroundColor: c.surface, borderColor: c.line, padding: 14, gap: 8, minHeight: 185 }]}>
      <Text style={[styles.title, { color: c.ink }]}>{folder.title}</Text>
      {folder.messages.map(text => <Text key={text} style={{ color: c.muted, fontSize: 14 }}>{text}</Text>)}
      <Pressable role="button" onPress={() => open('')} style={{ minHeight: 44, justifyContent: 'center', marginTop: 'auto', borderRadius: c.radius }}>
        <Text style={{ color: c.ink, fontWeight: '600' }}>Back to folders</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  group: { width: '100%', maxWidth: 294, borderWidth: 1, overflow: 'hidden' },
  row: { flexDirection: 'row', minHeight: 61, gap: 11, alignItems: 'center', paddingHorizontal: 15, paddingVertical: 10 },
  marker: { width: 32, height: 32, justifyContent: 'center', alignItems: 'center' },
  tab: { position: 'absolute', top: 9, left: 8, width: 8, height: 6, borderRadius: 2 },
  folder: { width: 16, height: 11, borderRadius: 2, marginTop: 2 },
  title: { fontSize: 15, letterSpacing: -0.2, fontWeight: '600' },
  arrow: { width: 7, height: 7, borderTopWidth: 1.5, borderRightWidth: 1.5, transform: [{ rotate: '45deg' }] },
})
