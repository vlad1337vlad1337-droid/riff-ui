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
// https://riffui.com/components/text-field/

import { useState } from 'react'
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }
export type TextFieldProps = Theme & TextInputProps & {
  label: string
  error?: string
}

export function TextField({
  label, error, style, onFocus, onBlur,
  accent = '#ff5425', dark = false, radius = 14, ...input
}: TextFieldProps) {
  const [focused, setFocused] = useState(false)
  const color = dark ? '#fafafa' : '#171717'
  const errorColor = dark ? '#ffa7a0' : '#b91c1c'
  const focusColor = dark ? '#bcbcc2' : '#57575e'
  const borderColor = error ? errorColor : focused ? focusColor : dark ? '#818185' : '#88888b'

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={error}
        aria-invalid={!!error}
        placeholderTextColor={dark ? '#aaaaaf' : '#727279'}
        selectionColor={accent}
        {...input}
        style={[styles.input, {
          boxShadow: focused ? '0 0 0 3px ' + color + '1c' : undefined,
          color, borderColor, outlineStyle: 'solid', outlineWidth: 0, outlineColor: 'transparent', borderRadius: radius, backgroundColor: dark ? '#202022' : '#fff',
        }, style]}
        onFocus={event => { setFocused(true); onFocus?.(event) }}
        onBlur={event => { setFocused(false); onBlur?.(event) }}
      />
      {!!error && <Text role="alert" style={[styles.error, { color: errorColor }]}>{error}</Text>}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [email, setEmail] = useState('')
  const [touched, setTouched] = useState(false)
  const invalid = touched && email.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  return (
    <View style={styles.example}>
      <TextField
        {...theme}
        label="Email address"
        value={email}
        onChangeText={setEmail}
        onBlur={() => setTouched(true)}
        placeholder="you@example.com"
        error={invalid ? 'Enter a valid email address.' : undefined}
        keyboardType="email-address"
        autoComplete="email"
        autoCapitalize="none"
        autoCorrect={false}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  field: { gap: 8 },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.2 },
  input: { fontSize: 16, minHeight: 48, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1.5 },
  error: { fontSize: 13 },
  example: { width: 232, maxWidth: '100%', minHeight: 101 },
})
