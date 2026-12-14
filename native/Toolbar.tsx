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
// https://riffui.com/components/toolbar/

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

export type ToolbarProps = Theme & {
  tools: readonly { label: string; icon: React.ReactNode; active?: boolean; onPress: () => void }[]
}

export function Toolbar({ tools, ...theme }: ToolbarProps) {
  const c = colors(theme)
  return (
    <View style={[s.row, { borderColor: c.line, borderWidth: 1, backgroundColor: c.surface,
      borderRadius: c.radius, padding: 5, gap: 4, flexWrap: 'wrap', justifyContent: 'center' }]}>
      {tools.map(tool => (
        <Pressable key={tool.label} role="button" accessibilityLabel={tool.label} aria-pressed={tool.active} onPress={tool.onPress}
          style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.target, {
            borderRadius: c.radius * 0.68, backgroundColor: pressed || hovered || tool.active ? c.soft : c.surface,
          }]}>
          {tool.icon}
          {tool.active && <View style={{ position: 'absolute', width: 12, height: 3, bottom: 4, borderRadius: 2, backgroundColor: c.accent }} />}
        </Pressable>
      ))}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const c = colors(theme)
  const [active, select] = React.useState(['Bold'])
  function format(name: string) {
    return {
      fontWeight: name.includes('Bold') ? '700' as const : '400' as const,
      fontStyle: name.includes('Italic') ? 'italic' as const : 'normal' as const,
      textDecorationLine: name.includes('Underline') && name.includes('Strike') ? 'underline line-through' as const
        : name.includes('Underline') ? 'underline' as const : name.includes('Strike') ? 'line-through' as const : 'none' as const,
    }
  }
  return (
    <View style={[s.center, { gap: 22 }]}>
      <Text style={[format(active.join(' ')), { fontSize: 27, color: c.ink }]}>Soundcheck</Text>
      <Toolbar {...theme} tools={['Bold', 'Italic', 'Underline', 'Strike'].map(label => ({
        label, active: active.includes(label),
        icon: <Text style={[format(label), { fontSize: 19, color: c.ink }]}>{label[0]}</Text>,
        onPress: () => select(active.includes(label) ? active.filter(x => x !== label) : [...active, label]),
      }))} />
    </View>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  center: { alignItems: 'center', justifyContent: 'center' },
  target: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
})
