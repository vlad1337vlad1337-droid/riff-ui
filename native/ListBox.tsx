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
// https://riffui.com/components/list-box/

import * as React from 'react'
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native'

type TouchState = { pressed: boolean; hovered?: boolean }
// Non-button roles in React Native Web need an explicit Space shortcut.
const spaceKey = Platform.OS === 'web' ? {
  onKeyDown(e: { key: string; repeat?: boolean; currentTarget: { click(): void; tagName: string }; preventDefault(): void }) {
    if (e.key !== ' ' || e.currentTarget.tagName === 'BUTTON') return
    e.preventDefault()
    if (!e.repeat) e.currentTarget.click()
  },
} : {}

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

export type ListBoxProps = Theme & {
  label: string
  options: readonly string[]
  value: readonly string[]
  onChange: (value: string[]) => void
}

export function ListBox({ label, options, value, onChange, ...theme }: ListBoxProps) {
  const c = colors(theme)
  return (
    <View style={[s.card, { borderRadius: c.radius, borderColor: c.line, backgroundColor: c.surface, padding: 7 }]}>
      <View style={s.item}>
        <Text role="heading" aria-level={2} style={[s.title, { color: c.ink, flex: 1 }]}>{label}</Text>
        <Text style={[s.small, { color: c.muted }]}>{value.length} / {options.length}</Text>
      </View>
      {options.map(option => {
        const checked = value.includes(option)
        return (
          <Pressable key={option} role="checkbox" {...spaceKey} aria-checked={checked}
            onPress={() => onChange(checked ? value.filter(x => x !== option) : [...value, option])}
            style={({ pressed, hovered }: TouchState) => [s.item, { backgroundColor: pressed || hovered ? c.soft : 'transparent', borderRadius: c.radius * 0.7 }]}>
            <Text style={[s.body, { color: c.ink, flex: 1 }]}>{option}</Text>
            <View style={[s.center, { width: 22, height: 22, borderRadius: Math.min(c.radius, 7),
              borderColor: checked ? c.accent : c.muted, borderWidth: 1.5, backgroundColor: checked ? c.accent : c.surface }]}>
              {checked && <View style={[s.check, { borderColor: inkOn(c.accent) }]} />}
            </View>
          </Pressable>
        )
      })}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [value, select] = React.useState(['Meetings', 'Deadlines'])
  return <ListBox {...theme} label="Calendars" options={['Meetings', 'Reminders', 'Deadlines', 'Birthdays']}
    value={value} onChange={select} />
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 306, borderWidth: 1, overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, lineHeight: 22, letterSpacing: -0.5, fontWeight: '700' },
  body: { fontSize: 14, lineHeight: 21 },
  small: { fontSize: 12, lineHeight: 17, fontWeight: '500' },
  item: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 10, paddingVertical: 6 },
  check: { width: 7, height: 12, borderRightWidth: 2, borderBottomWidth: 2, marginBottom: 3, transform: [{ rotate: '45deg' }] },
})
