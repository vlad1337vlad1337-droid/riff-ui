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
// https://riffui.com/components/app-layout/

import * as React from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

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

export type AppLayoutProps = Theme & {
  header: React.ReactNode
  children: React.ReactNode
  footer?: React.ReactNode
  insets?: { top: number; bottom: number }
}

export function AppLayout({ header, children, footer, insets, ...theme }: AppLayoutProps) {
  const c = colors(theme)
  return (
    <View style={{
      flex: 1, width: '100%', overflow: 'hidden', backgroundColor: c.surface,
      borderRadius: c.radius, paddingTop: insets?.top, paddingBottom: insets?.bottom,
    }}>
      <View style={{ paddingHorizontal: 14, paddingVertical: 11 }}>{header}</View>
      <View style={{ height: 2, width: 40, marginLeft: 14, borderRadius: 1, backgroundColor: c.accent }} />
      <ScrollView tabIndex={0} showsVerticalScrollIndicator={false} style={{ flex: 1, outlineColor: c.ink, outlineOffset: -3, backgroundColor: c.soft }}
        contentContainerStyle={{ padding: 14, gap: 10 }}>{children}</ScrollView>
      {footer != null && <View style={{ paddingHorizontal: 8, paddingVertical: 3 }}>{footer}</View>}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [tab, select] = React.useState('Today')
  const entries = tab === 'Today'
    ? ['Studio check', 'Mix session', 'Send samples', 'Rehearsal']
    : ['Record bass', 'Edit vocals', 'Publish mix', 'Send invoice']
  return (
    <View style={{ width: '100%', maxWidth: 284, height: 253 }}>
      <AppLayout {...theme}
        header={<Text role="heading" aria-level={2} style={[s.title, { color: c.ink }]}>{tab}</Text>}
        footer={<View style={s.row}>{['Today', 'Tomorrow'].map(label => (
          <Pressable role="button" key={label} aria-pressed={tab === label} accessibilityLabel={label} onPress={() => select(label)}
            style={({ pressed }) => [s.target, { flex: 1, opacity: pressed ? 0.75 : 1 }]}>
            <Text style={[s.label, { color: tab === label ? c.ink : c.muted }]}>{label}</Text>
            {tab === label && <View style={{ position: 'absolute', width: 14, height: 3, borderRadius: 2, backgroundColor: c.accent, bottom: 3 }} />}
          </Pressable>
        ))}</View>}>
        {entries.map((name, i) => (
          <View key={name} style={[s.item, { backgroundColor: c.surface, borderRadius: c.radius * 0.7 }]}>
            <Text style={[s.small, { color: c.muted }]}>{10 + i}:00</Text>
            <Text style={[s.label, { color: c.ink, flex: 1 }]}>{name}</Text>
          </View>
        ))}
      </AppLayout>
    </View>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  title: { fontSize: 17, lineHeight: 22, letterSpacing: -0.5, fontWeight: '700' },
  label: { fontSize: 14, lineHeight: 19, letterSpacing: -0.15, fontWeight: '600' },
  small: { fontSize: 12, lineHeight: 17, fontWeight: '500' },
  target: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
  item: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 10, paddingVertical: 6 },
})
