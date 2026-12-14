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
// https://riffui.com/components/form/

import { useRef, useState } from 'react'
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

export type FormField = {
  name: string
  label: string
  placeholder?: string
  required?: boolean
  email?: boolean
  validate?: (value: string) => string | undefined
}

export type FormProps = Theme & {
  fields: readonly FormField[]
  initialValues?: Record<string, string>
  submitLabel?: string
  onEdit?: () => void
  onSubmit: (values: Record<string, string>) => void
}

export function Form({ fields, initialValues = {}, submitLabel = 'Save', onEdit, onSubmit, ...theme }: FormProps) {
  const c = palette(theme)
  const [values, setValues] = useState(initialValues)
  const [attempted, setAttempted] = useState(false)
  const refs = useRef<Array<TextInput | null>>([])
  const [focused, focus] = useState('')
  const clean = Object.fromEntries(fields.map(f => [f.name, (values[f.name] ?? '').trim()]))
  const errors = fields.map(f => f.required && !clean[f.name] ? f.label + ' is required.' : f.validate?.(clean[f.name]))
  function submit() {
    setAttempted(true)
    const index = errors.findIndex(Boolean)
    if (index >= 0) return refs.current[index]?.focus()
    onSubmit(clean)
  }
  return (
    <View style={[s.root, {gap: 13}]}>
      {fields.map((f, index) => {
        const error = attempted && errors[index]
        const last = index === fields.length - 1
        return (
          <View key={f.name} style={{gap: 6}}>
            <Text style={[s.label, {color: c.text}]}>{f.label}{f.required ? ' *' : ''}</Text>
            <TextInput ref={node => { refs.current[index] = node }}
              value={values[f.name] ?? ''} onChangeText={text => { setValues(prev => ({...prev, [f.name]: text})); onEdit?.() }}
              accessibilityLabel={f.label + (f.required ? ', required' : '')} accessibilityHint={error || undefined}
              onFocus={() => focus(f.name)} onBlur={() => focus('')} placeholder={f.placeholder}
              keyboardType={f.email ? 'email-address' : 'default'} autoCapitalize={f.email ? 'none' : 'sentences'}
              autoCorrect={!f.email} placeholderTextColor={c.muted} returnKeyType={last ? 'done' : 'next'}
              onSubmitEditing={() => last ? submit() : refs.current[index + 1]?.focus()}
              style={[s.field, { boxShadow: focused === f.name ? '0 0 0 3px ' + c.text + '1c' : undefined,
                outlineStyle: 'solid', outlineWidth: 0, outlineColor: 'transparent', backgroundColor: c.surface, borderRadius: c.radius, color: c.text,
                borderColor: error ? c.danger : focused === f.name ? c.focus : c.input }]} />
            {!!error && <Text role="alert" style={[s.small, {color: c.danger}]}>{error}</Text>}
          </View>
        )
      })}
      <Pressable role="button" onPress={submit} style={({ pressed, hovered }: TouchState) => [s.action, {
        backgroundColor: c.accent, borderRadius: c.radius, opacity: pressed ? 0.8 : hovered ? 0.86 : 1,
      }]}>
        <Text style={[s.label, {color: foreground(c.accent)}]}>{submitLabel}</Text>
      </Pressable>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [saved, setSaved] = useState('')
  const fields = [
    {name: 'name', label: 'Display name', required: true, placeholder: 'Mira'},
    {name: 'email', label: 'Email', required: true, email: true, placeholder: 'mira@example.com',
      validate: (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? undefined : 'Enter a valid email address.'},
  ]
  return (
    <Form {...theme} fields={fields} initialValues={{ name: 'Mira' }}
      onEdit={() => setSaved('')} submitLabel={saved ? 'Saved for ' + saved : 'Save profile'}
      onSubmit={values => setSaved(values.name)} />
  )
}

const s = StyleSheet.create({
  root: { width: '100%', maxWidth: 286, gap: 8, alignSelf: 'center' },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  small: { fontSize: 13, lineHeight: 18, flexShrink: 1 },
  field: { minHeight: 50, borderWidth: 1, paddingHorizontal: 13, paddingVertical: 11, fontSize: 16 },
  action: { paddingVertical: 9, paddingHorizontal: 12, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
})
