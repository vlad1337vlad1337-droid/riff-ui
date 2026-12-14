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
// https://riffui.com/components/rich-text-editor/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'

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

// Access the platform preference after mount so SSR and the first render match.
function useReducedMotion() {
  const [reduced, setReduced] = useState(true)
  useEffect(() => {
    if (Platform.OS === 'web') {
      type Media = {
        matches: boolean
        addEventListener?: (name: string, fn: () => void) => void
        removeEventListener?: (name: string, fn: () => void) => void
      }
      const media = (globalThis as { matchMedia?: (query: string) => Media }).matchMedia?.('(prefers-reduced-motion: reduce)')
      if (!media) return
      const update = () => setReduced(media.matches)
      update()
      media.addEventListener?.('change', update)
      return () => media.removeEventListener?.('change', update)
    }
    let active = true
    const handle = (value: boolean) => { if (active) setReduced(value) }
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', handle)
    AccessibilityInfo.isReduceMotionEnabled().then(handle, () => handle(true))
    return () => { active = false; sub.remove() }
  }, [])
  return reduced
}

function useReveal(key: string | number | boolean) {
  const reduced = useReducedMotion()
  const [progress] = useState(() => new Animated.Value(1))
  const previous = useRef(key)
  useEffect(() => {
    const changed = key !== previous.current
    previous.current = key
    if (!changed || reduced) return progress.setValue(1)
    progress.setValue(0)
    const animation = Animated.timing(progress, {
      toValue: 1, duration: 145, easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    })
    animation.start()
    return () => animation.stop()
  }, [key, progress, reduced])
  return {
    opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }),
  }
}

const tools = [
  ['Bold', '**', 'B'], ['Italic', '_', 'I'], ['Strike', '~~', 'S'], ['Code', '`', '<>'],
] as const

// Inline formatting only. HTML and URLs stay plain text.
function renderInline(text: string, muted: string) {
  return text.split(/(\*\*[^*]+\*\*|_[^_]+_|~~[^~]+~~|`[^`]+`)/g).map((token, i) => {
    if (i % 2 === 0) return token
    const marker = token[0]
    const len = marker === '*' || marker === '~' ? 2 : 1
    return (
      <Text key={i} style={{
        fontWeight: marker === '*' ? '700' : '400',
        fontStyle: marker === '_' ? 'italic' : 'normal',
        textDecorationLine: marker === '~' ? 'line-through' : 'none',
        backgroundColor: marker === '`' ? muted : 'transparent',
        fontFamily: marker === '`' ? (Platform.OS === 'ios' ? 'Menlo' : 'monospace') : undefined,
      }}>
        {token.slice(len, -len)}
      </Text>
    )
  })
}

export type RichTextEditorProps = Theme & {
  label: string
  value: string
  onChange: (text: string) => void
  placeholder?: string
}

export function RichTextEditor({ label, value, onChange, placeholder = 'Write a note…', ...theme }: RichTextEditorProps) {
  const c = palette(theme)
  const [focused, focus] = useState(false)
  const [preview, show] = useState(false)
  const motion = useReveal(preview)
  const input = useRef<TextInput>(null)
  const selection = useRef({ start: 0, end: 0 })
  const [range, setRange] = useState<{start: number; end: number} | undefined>()
  function format(marker: string) {
    // Web can dispatch the final selection change after the toolbar takes focus.
    if (Platform.OS === 'web' && input.current) {
      const field = input.current as unknown as {selectionStart: number; selectionEnd: number}
      selection.current = { start: field.selectionStart, end: field.selectionEnd }
    }
    const start = Math.min(selection.current.start, value.length)
    const end = Math.min(selection.current.end, value.length)
    const before = value.slice(0, start)
    const after = value.slice(end)
    const text = value.slice(start, end)
    const wrapped = before.endsWith(marker) && after.startsWith(marker)
    const included = text.length > marker.length * 2 && text.startsWith(marker) && text.endsWith(marker)
    const next = wrapped
      ? before.slice(0, -marker.length) + text + after.slice(marker.length)
      : included
        ? before + text.slice(marker.length, -marker.length) + after
        : before + marker + (text || 'text') + marker + after
    const first = wrapped ? start - marker.length : included ? start : start + marker.length
    const last = first + (included && !wrapped ? text.length - marker.length * 2 : (text || 'text').length)
    const cursor = { start: first, end: last }
    selection.current = cursor
    onChange(next)
    setRange(cursor)
    input.current?.focus()
  }
  return (
    <View style={[s.card, {borderColor: c.line, borderRadius: c.radius + 6, backgroundColor: c.surface, padding: 10, gap: 7}]}>
      <View style={[s.between, {paddingLeft: 5}]}>
        <Text style={[s.label, {color: c.text}]}>{label}</Text>
        <Pressable role="button" onPress={() => { show(!preview); setRange(undefined) }}
          style={({ pressed, hovered }: TouchState) => [s.center, {minHeight: 44, paddingHorizontal: 10, opacity: pressed ? 0.7 : hovered ? 0.86 : 1}]}>
          <View style={[s.row, {gap: 6}]}>
            <View style={[s.dot, {backgroundColor: c.accent}]} />
            <Text style={[s.small, {color: c.text, fontWeight: '600'}]}>{preview ? 'Edit' : 'Preview'}</Text>
          </View>
        </Pressable>
      </View>
      <Animated.View style={motion}>
        {preview ? (
          <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={false} style={{ height: 159 }} contentContainerStyle={{padding: 6}}>
            <Text style={{color: c.text, fontSize: 16, lineHeight: 24}}>
              {value ? renderInline(value, c.soft) : placeholder}
            </Text>
          </ScrollView>
        ) : (
          <TextInput ref={input} accessibilityLabel={label} multiline value={value}
            onChangeText={text => { setRange(undefined); onChange(text) }}
            selection={range} onSelectionChange={e => {
              selection.current = e.nativeEvent.selection
              if (range) setRange(undefined)
            }}
            placeholder={placeholder} placeholderTextColor={c.muted} textAlignVertical="top"
            onFocus={() => focus(true)} onBlur={() => focus(false)}
            style={{ boxShadow: focused ? '0 0 0 3px ' + c.text + '1c' : undefined, outlineStyle: 'solid', outlineWidth: 0, outlineColor: 'transparent',
              height: 108, padding: 8, borderRadius: c.radius, borderColor: focused ? c.focus : c.input,
              borderWidth: 1, fontSize: 16, lineHeight: 22, color: c.text }} />
        )}
      </Animated.View>
      {!preview && (
        <View style={[s.row, {justifyContent: 'space-evenly', backgroundColor: c.soft, borderRadius: c.radius}]}>
          {tools.map(([name, marker, caption]) => (
            <Pressable key={name} role="button" accessibilityLabel={name} onPress={() => format(marker)}
              style={({ pressed, hovered }: TouchState) => [s.iconButton, {opacity: pressed ? 0.55 : hovered ? 0.86 : 1}]}>
              <Text style={{fontWeight: name === 'Bold' ? '800' : '500', fontSize: 17, color: c.text,
                textDecorationLine: name === 'Strike' ? 'line-through' : 'none', fontStyle: name === 'Italic' ? 'italic' : 'normal'}}>
                {caption}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [note, setNote] = useState('Meet at the **studio**\nBring a sketchbook.')
  return <RichTextEditor {...theme} label="Note" value={note} onChange={setNote} />
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 312, borderWidth: 1, padding: 12, gap: 10, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  center: { alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  small: { fontSize: 13, lineHeight: 18, flexShrink: 1 },
  iconButton: { width: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  dot: { width: 6, height: 6, borderRadius: 4 },
})
