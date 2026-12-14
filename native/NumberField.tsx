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
// https://riffui.com/components/number-field/

import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native'

type TouchState = { pressed: boolean; hovered?: boolean }
type Theme = { accent?: string; dark?: boolean; radius?: number }

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent, radius,
    text: dark ? '#f6f6f7' : '#171719',
    muted: dark ? '#c1c1c5' : '#606067',
    line: dark ? '#4a4a50' : '#dddddf',
    input: dark ? '#898991' : '#88888e',
    focus: dark ? '#d2d2d7' : '#46464a',
    surface: dark ? '#252527' : '#fff',
    soft: dark ? '#343438' : '#f1f1f3',
    danger: dark ? '#ffa8a2' : '#ad2921',
  }
}

// Use black or white text with the stronger contrast against a six-digit hex fill.
function foreground(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const n = parseInt(hex.slice(i, i + 2), 16) / 255
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? '#000' : '#fff'
}

export type NumberFieldProps = Theme & {
  label: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
}

export function NumberField({ label, value, onChange, min = 0, max = 100, step = 1, ...theme }: NumberFieldProps) {
  const c = palette(theme)
  const [draft, setDraft] = useState(String(value))
  const [focused, focus] = useState(false)
  const amount = Math.abs(step) || 1
  useEffect(() => { setDraft(String(value)) }, [value])

  function submit(n: number) {
    const next = Number.isFinite(n) ? Math.min(max, Math.max(min, Number(n.toFixed(8)))) : value
    setDraft(String(next))
    if (next !== value) onChange(next)
  }
  function parse() {
    return draft.trim() ? Number(draft.replace(',', '.')) : value
  }
  function stepButton(direction: -1 | 1) {
    const plus = direction > 0
    const disabled = plus ? value >= max : value <= min
    return (
      <Pressable
        role="button"
        accessibilityLabel={(plus ? 'Increase ' : 'Decrease ') + label}
        disabled={disabled}
        onPress={() => submit(value + amount * direction)}
        style={({ pressed, hovered }: TouchState) => [s.iconButton, {
          backgroundColor: plus ? c.accent : c.soft, opacity: disabled ? 0.45 : pressed ? 0.75 : hovered ? 0.86 : 1,
          borderRadius: c.radius,
        }]}
      >
        <View style={[s.strike, { backgroundColor: plus ? foreground(c.accent) : c.text }]} />
        {plus && <View style={[s.strike, s.vertical, { backgroundColor: foreground(c.accent) }]} />}
      </Pressable>
    )
  }
  return (
    <View style={[s.root, { maxWidth: 236 }]}>
      <Text style={[s.label, { color: c.text }]}>{label}</Text>
      <View style={[s.inputRow, {
        boxShadow: focused ? '0 0 0 3px ' + c.text + '1c' : undefined,
        borderColor: focused ? c.focus : c.input, backgroundColor: c.surface,
        borderRadius: c.radius + 4, padding: 4,
      }]}>
        {stepButton(-1)}
        <TextInput
          accessibilityLabel={label}
          inputMode="decimal" selectTextOnFocus
          value={draft} onChangeText={setDraft}
          onFocus={() => focus(true)}
          onBlur={() => { focus(false); submit(parse()) }}
          onKeyPress={e => {
            const key = e.nativeEvent.key
            if (key === 'ArrowUp' || key === 'ArrowDown') {
              e.preventDefault()
              submit(parse() + (key === 'ArrowUp' ? amount : -amount))
            }
          }}
          selectionColor={c.accent}
          style={[s.input, s.digits, { outlineStyle: 'solid', outlineWidth: 0, outlineColor: 'transparent', textAlign: 'center', fontWeight: '600', color: c.text }]}
        />
        {stepButton(1)}
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [guests, update] = useState(4)
  return <NumberField {...theme} label="Guests" min={1} max={16} value={guests} onChange={update} />
}

const s = StyleSheet.create({
  root: { width: '100%', maxWidth: 286, gap: 8, alignSelf: 'center' },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  digits: { fontVariant: ['tabular-nums'] },
  inputRow: { minHeight: 50, borderWidth: 1, flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, minWidth: 0, minHeight: 48, paddingVertical: 10, paddingHorizontal: 12, fontSize: 16 },
  iconButton: { width: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  strike: { width: 16, height: 2, borderRadius: 2 },
  vertical: { position: 'absolute', transform: [{ rotate: '90deg' }] },
})
