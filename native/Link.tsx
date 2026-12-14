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
// https://riffui.com/components/link/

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

export type LinkProps = Theme & {
  label: string
  onPress: () => void
  external?: boolean
}

export function Link({ label, onPress, external = false, ...theme }: LinkProps) {
  const c = colors(theme)
  return (
    <Pressable role="link" onPress={onPress} accessibilityLabel={label}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.item, { alignSelf: 'flex-start', borderRadius: c.radius, backgroundColor: pressed || hovered ? c.soft : 'transparent' }]}>
      <View style={{ flexShrink: 1, borderBottomWidth: 2, borderColor: c.accent, paddingBottom: 1 }}>
        <Text style={[s.label, { color: c.ink }]}>{label}</Text>
      </View>
      <View style={[s.chevron, { borderColor: c.ink, transform: [{ rotate: external ? '-90deg' : '-45deg' }] }]} />
    </Pressable>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [details, show] = React.useState(false)
  return (
    <View style={[s.card, s.pad, { borderRadius: c.radius, borderColor: c.line, backgroundColor: c.surface, gap: 5 }]}>
      <Text style={[s.small, { color: c.muted }]}>Field guide</Text>
      <Text role="heading" aria-level={2} style={[s.title, { color: c.ink }]}>{details ? 'Capture room tone' : 'Recording outdoors'}</Text>
      <Text style={[s.body, { color: c.muted, minHeight: 63 }]}>{details
        ? 'Record the room for 30 seconds before anyone speaks.'
        : 'A quick guide to collecting natural sound.'}</Text>
      <View style={{ marginLeft: -10 }}>
        <Link {...theme} label={details ? 'Back to guide' : 'Read the first tip'} onPress={() => show(!details)} />
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 306, borderWidth: 1, overflow: 'hidden' },
  pad: { padding: 15, gap: 12 },
  title: { fontSize: 17, lineHeight: 22, letterSpacing: -0.5, fontWeight: '700' },
  label: { fontSize: 14, lineHeight: 19, letterSpacing: -0.15, fontWeight: '600' },
  body: { fontSize: 14, lineHeight: 21 },
  small: { fontSize: 12, lineHeight: 17, fontWeight: '500' },
  item: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 10, paddingVertical: 6 },
  chevron: { width: 8, height: 8, borderRightWidth: 2, borderBottomWidth: 2, transform: [{ rotate: '-45deg' }] },
})
