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
// https://riffui.com/components/breadcrumbs/

import * as React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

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

export type BreadcrumbsProps = Theme & {
  items: readonly string[]
  onNavigate: (index: number) => void
}

export function Breadcrumbs({ items, onNavigate, ...theme }: BreadcrumbsProps) {
  const c = colors(theme)
  return (
    <View style={[s.row, { flexWrap: 'wrap', gap: 2 }]}>
      {items.map((label, index) => {
        const last = index === items.length - 1
        return (
          <View key={index} style={[s.row, { gap: 4, maxWidth: '100%' }]}>
            {index > 0 && <View style={[s.chevron, { borderColor: c.muted, width: 6, height: 6 }]} />}
            {last ? (
              <View style={[s.item, { gap: 5, paddingHorizontal: 6 }]}>
                <View style={[s.dot, { backgroundColor: c.accent }]} />
                <Text style={[s.label, { color: c.ink, flexShrink: 1 }]}>{label}</Text>
              </View>
            ) : (
              <Pressable role="link" onPress={() => onNavigate(index)}
                style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.target, {
                  paddingHorizontal: 5, borderRadius: c.radius, backgroundColor: pressed || hovered ? c.soft : 'transparent',
                }]}>
                <Text style={[s.body, { color: c.muted }]}>{label}</Text>
              </Pressable>
            )}
          </View>
        )
      })}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [depth, setDepth] = React.useState(2)
  const folders = ['Files', 'Audio', 'Loops']
  return (
    <View style={[s.card, { padding: 9, backgroundColor: c.surface, borderColor: c.line, borderRadius: c.radius }]}>
      <Breadcrumbs {...theme} items={folders.slice(0, depth + 1)} onNavigate={setDepth} />
      <View style={[s.line, { backgroundColor: c.line }]} />
      {depth < 2 ? (
        <Pressable role="button" onPress={() => setDepth(depth + 1)} style={s.item}>
          <View style={{ width: 19, height: 14, borderRadius: 3, backgroundColor: c.accent }}>
            <View style={{ width: 10, height: 5, borderRadius: 2, marginTop: -3, backgroundColor: c.accent }} />
          </View>
          <Text style={[s.label, { color: c.ink, flex: 1 }]}>{folders[depth + 1]}</Text>
          <View style={[s.chevron, { borderColor: c.muted }]} />
        </Pressable>
      ) : ['Sunset.wav', 'Orbit.wav'].map((file, i) => (
        <View key={file} style={s.item}>
          <View style={[s.row, { gap: 2 }]}>{[9, 17, 12, 6].map(h =>
            <View key={h} style={[s.bar, { width: 3, height: h, backgroundColor: c.accent }]} />
          )}</View>
          <Text style={[s.label, { color: c.ink, flex: 1 }]}>{file}</Text>
          <Text style={[s.small, { color: c.muted }]}>{i ? '2 MB' : '5 MB'}</Text>
        </View>
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 306, borderWidth: 1, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  label: { fontSize: 14, lineHeight: 19, letterSpacing: -0.15, fontWeight: '600' },
  body: { fontSize: 14, lineHeight: 21 },
  small: { fontSize: 12, lineHeight: 17, fontWeight: '500' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  bar: { width: 4, borderRadius: 3 },
  target: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
  item: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 10, paddingVertical: 6 },
  chevron: { width: 8, height: 8, borderRightWidth: 2, borderBottomWidth: 2, transform: [{ rotate: '-45deg' }] },
  line: { height: 1, alignSelf: 'stretch' },
})
