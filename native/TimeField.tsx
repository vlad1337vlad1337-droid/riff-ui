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
// https://riffui.com/components/time-field/

import { useEffect, useRef, useState } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native'

type TouchState = { pressed: boolean; hovered?: boolean }
type Theme = { accent?: string; dark?: boolean; radius?: number }

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent, radius, dark,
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

// Preserve the hue of thin indicators when the accent approaches the surface.
function indicatorColor(hex: string, darkSurface: boolean) {
  if (!/^#[a-f\d]{6}$/i.test(hex)) return hex
  const channels = [1, 3, 5].map(i => {
    const n = parseInt(hex.slice(i, i + 2), 16) / 255
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
  })
  const level = channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
  const target = darkSurface ? Math.max(level, 0.26) : Math.min(level, 0.21)
  if (target === level) return hex
  const end = darkSurface ? 1 : 0
  return '#' + channels.map(n => {
    const linear = n + (end - n) * (target - level) / (end - level)
    const srgb = linear <= 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055
    return Math.round(255 * srgb).toString(16).padStart(2, '0')
  }).join('')
}

export type TimeFieldProps = Theme & {
  label: string
  value: string
  onChange: (time: string) => void
}

export function TimeField({ label, value, onChange, ...theme }: TimeFieldProps) {
  const c = palette(theme)
  const [focused, focus] = useState(-1)
  const minutes = useRef<TextInput>(null)
  const [error, setError] = useState('')
  const [draft, setDraft] = useState(value.split(':'))
  useEffect(() => { setDraft(value.split(':')); setError('') }, [value])
  function commit(parts: string[]) {
    const valid = parts.length === 2 && parts.every((p,i) => /^\d{1,2}$/.test(p) && Number(p) <= (i ? 59 : 23))
    if (!valid) return setError('Use hours 00–23 and minutes 00–59.')
    const next = parts.map(p => p.padStart(2, '0'))
    setDraft(next)
    setError('')
    if (next.join(':') !== value) onChange(next.join(':'))
  }
  function change(index: number, raw: string) {
    if (/^\d{1,2}:\d{2}$/.test(raw)) return commit(raw.split(':'))
    const text = raw.replace(/\D/g,'').slice(0,2)
    const next = draft.map((item, i) => i === index ? text : item)
    setDraft(next)
    setError('')
    if (text.length === 2) {
      commit(next)
      if (!index && Number(text) < 24) requestAnimationFrame(() => minutes.current?.focus())
    }
  }
  function part(index: number) {
    const unit = index === 0 ? 'Hours' : 'Minutes'
    const limit = index === 0 ? 24 : 60
    function step(n: number) {
      const current = Number(draft[index]) || 0
      const next = ((current + limit + n) % limit).toString().padStart(2,'0')
      commit(draft.map((p, i) => i === index ? next : p))
    }
    function arrow(n: number) {
      return (
        <Pressable role="button" accessibilityLabel={(n > 0 ? 'Increase ' : 'Decrease ') + unit}
          onPress={() => step(n)} style={({ pressed, hovered }: TouchState) => [s.center, {minHeight: 44, width: '100%',
            borderRadius: c.radius, outlineColor: c.text, outlineOffset: -2, backgroundColor: pressed || hovered ? c.soft : 'transparent'}]}>
          <View style={[s.arrow, {borderColor: indicatorColor(c.accent, c.dark), transform: [{rotate: n > 0 ? '-45deg' : '135deg'}]}]} />
        </Pressable>
      )
    }
    return (
      <View style={[s.fill, s.center]}>
        {arrow(1)}
        <TextInput ref={index ? minutes : undefined} value={draft[index]} onChangeText={text => change(index, text)}
          onFocus={() => focus(index)} onBlur={() => { focus(-1); if (draft.join(':') !== value) commit(draft) }}
          onKeyPress={e => {
            const { key } = e.nativeEvent
            if (key !== 'ArrowUp' && key !== 'ArrowDown') return
            e.preventDefault()
            step(key === 'ArrowUp' ? 1 : -1)
          }}
          selectTextOnFocus keyboardType="number-pad"  accessibilityLabel={label + ' ' + unit}
          style={[s.digits, {boxShadow: focused === index ? '0 0 0 3px ' + c.text + '1c' : undefined, outlineStyle: 'solid', outlineWidth: 0, outlineColor: 'transparent',
            width: '100%', textAlign: 'center', fontSize: 27, fontWeight: '600',
            minHeight: 55, borderWidth: 1, borderRadius: c.radius, borderColor: focused === index ? c.focus : c.input,
            color: c.text, backgroundColor: c.surface }]} />
        {arrow(-1)}
      </View>
    )
  }
  return (
    <View style={[s.root, {maxWidth: 210, minHeight: 196, gap: 0}]}>
      <View style={s.between}>
        <Text style={[s.label, { color: c.text }]}>{label}</Text>
        <Text style={[s.tiny, { color: c.muted }]}>24H</Text>
      </View>
      <View style={s.between}>
        {part(0)}
        <Text style={{fontWeight: '700', fontSize: 24, color: c.muted}}>:</Text>
        {part(1)}
      </View>
      {!!error && <Text role="alert" style={[s.small, {color: c.danger}]}>{error}</Text>}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [time, setTime] = useState('09:30')
  return <TimeField {...theme} label="Start time" value={time} onChange={setTime} />
}

const s = StyleSheet.create({
  root: { width: '100%', maxWidth: 286, gap: 8, alignSelf: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  center: { alignItems: 'center', justifyContent: 'center' },
  fill: { flex: 1, minWidth: 0 },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  small: { fontSize: 13, lineHeight: 18, flexShrink: 1 },
  tiny: { fontSize: 12, fontWeight: '500', letterSpacing: -0.15, flexShrink: 1 },
  digits: { fontVariant: ['tabular-nums'] },
  arrow: { width: 8, height: 8, borderTopWidth: 2, borderRightWidth: 2, borderRadius: 1 },
})
