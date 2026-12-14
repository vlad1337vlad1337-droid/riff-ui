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
// https://riffui.com/components/pagination/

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

function inkOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? '#000' : '#fff'
}

export type PaginationProps = Theme & {
  page: number
  total: number
  onChange: (page: number) => void
}

export function Pagination({ page, total, onChange, ...theme }: PaginationProps) {
  const c = colors(theme)
  const last = Math.max(1, Math.floor(total))
  const current = Math.max(1, Math.min(last, Math.floor(page)))
  const start = Math.max(1, Math.min(last - 2, current - 1))
  const pages = Array.from({ length: Math.min(last, 3) }, (_, i) => i + start)
  function arrow(next: boolean) {
    const disabled = next ? current >= last : current <= 1
    return (
      <Pressable role="button" accessibilityLabel={next ? 'Next page' : 'Previous page'} disabled={disabled}
        onPress={() => onChange(current + (next ? 1 : -1))}
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.target, {
          minWidth: 38, flex: 1, borderRadius: c.radius, backgroundColor: pressed || hovered ? c.soft : 'transparent',
        }]}>
        <View style={[s.chevron, { borderColor: c.ink, opacity: disabled ? 0.33 : 1, transform: [{ rotate: next ? '-45deg' : '135deg' }] }]} />
      </Pressable>
    )
  }
  return (
    <View style={[s.row, { width: '100%', maxWidth: 260, gap: 2 }]}>
      {arrow(false)}
      {pages.map(n => (
        <Pressable role="button" key={n} aria-pressed={current === n} accessibilityLabel={'Page ' + n + ' of ' + last}
          onPress={() => onChange(n)} style={({ pressed }) => [s.target, {
            minWidth: 38, flex: 1, borderRadius: c.radius, backgroundColor: n === current ? c.accent : pressed ? c.soft : c.surface,
          }]}>
          <Text style={[s.label, { color: n === current ? inkOn(c.accent) : c.ink }]}>{n}</Text>
        </Pressable>
      ))}
      {arrow(true)}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [page, go] = React.useState(2)
  const sets = ['Glass', 'Mist', 'Copper', 'Clay', 'Ice', 'Sand', 'Ash', 'Amber']
  return (
    <View style={{ width: '100%', maxWidth: 254, gap: 13 }}>
      <View style={[s.card, s.pad, { backgroundColor: c.surface, borderRadius: c.radius, borderColor: c.line }]}>
        <View style={[s.row, { gap: 3 }]}>
          {Array.from({ length: 20 }, (_, i) =>
            <View key={i} style={{ flex: 1, height: 50, borderRadius: 4, backgroundColor: c.accent, opacity: 0.18 + 0.82 * Math.abs(Math.cos(i * 0.12 * page)) }} />
          )}
        </View>
        <View style={s.row}>
          <Text style={[s.title, { flex: 1, color: c.ink }]}>{sets[page - 1]}</Text>
          <Text style={[s.small, { color: c.muted }]}>{page} / {sets.length}</Text>
        </View>
      </View>
      <Pagination {...theme} page={page} total={sets.length} onChange={go} />
    </View>
  )
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 306, borderWidth: 1, overflow: 'hidden' },
  pad: { padding: 15, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  title: { fontSize: 17, lineHeight: 22, letterSpacing: -0.5, fontWeight: '700' },
  label: { fontSize: 14, lineHeight: 19, letterSpacing: -0.15, fontWeight: '600' },
  small: { fontSize: 12, lineHeight: 17, fontWeight: '500' },
  target: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
  chevron: { width: 8, height: 8, borderRightWidth: 2, borderBottomWidth: 2, transform: [{ rotate: '-45deg' }] },
})
