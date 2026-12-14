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

// Category: Date & time
// https://riffui.com/components/date-field/

import { useEffect, useState } from 'react'
import { StyleSheet, Text, TextInput, View } from 'react-native'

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

function two(value: number) {
  return String(value).padStart(2, '0')
}

function split(date: Date) {
  return [two(date.getMonth() + 1), two(date.getDate()), String(date.getFullYear())]
}

function parse(parts: string[]) {
  const month = Number(parts[0])
  const day = Number(parts[1])
  const year = Number(parts[2])
  if (year < 1000 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) return null
  const result = new Date(year, month - 1, day, 12)
  return result.getMonth() === month - 1 && result.getDate() === day ? result : null
}

export type DateFieldProps = Theme & {
  label: string
  value: Date
  onChange: (day: Date) => void
}

export function DateField({ label, value, onChange, ...theme }: DateFieldProps) {
  const c = palette(theme)
  const [parts, edit] = useState(() => split(value))
  const [focus, setFocus] = useState(-1)
  const year = value.getFullYear()
  const month = value.getMonth()
  const day = value.getDate()
  useEffect(() => { edit([two(month + 1), two(day), String(year)]) }, [year, month, day])
  const invalid = !parse(parts) && (focus < 0 || parts.every((p, i) => p.length === (i === 2 ? 4 : 2)))
  function change(index: number, text: string, commit = false) {
    const digits = text.replace(/\D/g, '')
    const next = [...parts]
    next[index] = commit && index < 2 && digits ? digits.padStart(2, '0') : digits
    edit(next)
    const result = parse(next)
    if (result && (commit || next[index]!.length === (index === 2 ? 4 : 2))) {
      if (result.getDate() !== day || result.getMonth() !== month || result.getFullYear() !== year) onChange(result)
    }
  }
  return (
    <View style={[s.root, { minHeight: 101 }]}>
      <View style={s.between}>
        <Text style={[s.label, { color: c.text }]}>{label}</Text>
        <Text style={[s.tiny, { color: c.muted }]}>MM / DD / YYYY</Text>
      </View>
      <View style={[s.inputRow, {
        boxShadow: focus >= 0 ? '0 0 0 3px ' + c.text + '1c' : undefined,
        borderColor: invalid ? c.danger : focus >= 0 ? c.focus : c.input,
        borderRadius: c.radius, backgroundColor: c.surface, paddingHorizontal: 5,
      }]}>
        {['Month', 'Day', 'Year'].map((name, i) => (
          <View key={name} style={[s.row, { flex: i === 2 ? 1.24 : 1 }]}>
            <TextInput
              accessibilityLabel={label + ', ' + name}
              aria-invalid={invalid}
              value={parts[i]}
              onChangeText={text => change(i, text)}
              inputMode="numeric" selectTextOnFocus
              maxLength={i === 2 ? 4 : 2}
              onFocus={() => setFocus(i)}
              onBlur={() => { setFocus(-1); change(i, parts[i]!, true) }}
              placeholder={i === 2 ? 'YYYY' : i === 1 ? 'DD' : 'MM'}
              placeholderTextColor={c.muted}
              selectionColor={c.accent}
              style={[s.input, s.digits, { outlineStyle: 'solid', outlineWidth: 0, outlineColor: 'transparent', textAlign: 'center', color: c.text, paddingHorizontal: 2 }]}
            />
            {i !== 2 && <Text style={{ color: c.muted }}>/</Text>}
          </View>
        ))}
      </View>
      {invalid && <Text role="alert" style={[s.small, { color: c.danger }]}>Enter a valid calendar date.</Text>}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [date, update] = useState(() => new Date(2028, 1, 29, 12))
  return <DateField {...theme} label="Event date" value={date} onChange={update} />
}

const s = StyleSheet.create({
  root: { width: '100%', maxWidth: 286, gap: 8, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  small: { fontSize: 13, lineHeight: 18, flexShrink: 1 },
  tiny: { fontSize: 12, fontWeight: '500', letterSpacing: -0.15, flexShrink: 1 },
  digits: { fontVariant: ['tabular-nums'] },
  inputRow: { minHeight: 50, borderWidth: 1, flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, minWidth: 0, minHeight: 48, paddingVertical: 10, paddingHorizontal: 12, fontSize: 16 },
})
