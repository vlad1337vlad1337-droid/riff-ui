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

// Category: AI
// https://riffui.com/components/prompt-input/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'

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
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map(i => {
    const n = parseInt(hex.slice(i, i + 2), 16) / 255
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? '#000' : '#fff'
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
      // Defer OS preference changes so a page with many mounted previews can update safely.
      let timer: ReturnType<typeof setTimeout> | undefined
      const changed = () => {
        if (timer !== undefined) clearTimeout(timer)
        timer = setTimeout(update, 0)
      }
      media.addEventListener?.('change', changed)
      return () => { if (timer !== undefined) clearTimeout(timer); media.removeEventListener?.('change', changed) }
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
      toValue: 1, duration: 180, easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    })
    animation.start()
    return () => animation.stop()
  }, [key, progress, reduced])
  return {
    opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1] }),
  }
}

function SendIcon({ color }: { color: string }) {
  return (
    <View aria-hidden style={s.sendIcon}>
      <View style={[s.stem, { backgroundColor: color }]} />
      <View style={[s.arrowHead, { borderColor: color }]} />
    </View>
  )
}

export type PromptInputProps = Theme & {
  value: string
  onChange: (text: string) => void
  onSend: (text: string) => void
  busy: boolean
  onStop: () => void
  placeholder?: string
}

export function PromptInput({
  value, onChange, onSend, busy, onStop, placeholder = 'Ask a question', ...theme
}: PromptInputProps) {
  const c = palette(theme)
  const [focused, focus] = useState(false)
  const reveal = useReveal(busy)
  const length = Array.from(value).length
  const blocked = !busy && !value.trim()
  const keyboard = Platform.OS === 'web' ? {
    onKeyPress: (event: { nativeEvent: { key: string; metaKey?: boolean; ctrlKey?: boolean; isComposing?: boolean }; preventDefault: () => void }) => {
      const key = event.nativeEvent
      if (!key.isComposing && !busy && !blocked && key.key === 'Enter' && (key.metaKey || key.ctrlKey)) {
        event.preventDefault()
        onSend(value.trim())
      }
    },
  } : {}
  return (
    <View style={[s.card, {
      backgroundColor: c.surface, borderColor: focused ? c.focus : c.input, borderRadius: c.radius + 6,
      gap: 4, padding: 8,
      boxShadow: focused ? (theme.dark ? '0 0 0 3px rgba(255,255,255,0.17)' : '0 0 0 3px rgba(22,22,25,0.10)') : 'none',
    }]}>
      <TextInput
        {...keyboard}
        accessibilityLabel="Prompt"
        multiline editable={!busy} underlineColorAndroid="transparent"
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={c.muted}
        onFocus={() => focus(true)} onBlur={() => focus(false)}
        selectionColor={c.accent}
        style={[s.prompt, { color: c.text, borderRadius: c.radius, outlineWidth: 0 }]}
      />
      <View style={[s.between, { paddingLeft: 6 }]}>
        <Animated.View style={[s.row, reveal, { gap: 6, flex: 1 }]}>
          <View style={[s.dot, { backgroundColor: busy ? c.accent : c.muted }]} />
          <Text accessibilityLiveRegion="polite" style={[s.small, { color: c.muted, fontVariant: ['tabular-nums'] }]}>
            {busy ? 'In progress' : length + (length === 1 ? ' character' : ' characters')}
          </Text>
        </Animated.View>
        <Pressable
          role="button" accessibilityLabel={busy ? 'Stop response' : 'Send prompt'}
          disabled={blocked}
          onPress={() => { if (busy) onStop(); else onSend(value.trim()) }}
          style={({ pressed }) => [s.iconButton, {
            backgroundColor: blocked ? c.soft : busy ? c.text : c.accent,
            borderRadius: Math.min(22, c.radius * 1.6), opacity: pressed ? 0.7 : 1,
          }]}
        >
          {busy ? <View style={[s.stop, { backgroundColor: c.surface }]} />
            : <SendIcon color={blocked ? c.muted : foreground(c.accent)} />}
        </Pressable>
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [value, edit] = useState('Suggest a name for my travel journal.')
  const [running, run] = useState(false)
  return (
    <PromptInput
      {...theme}
      value={value}
      onChange={edit}
      busy={running}
      onSend={() => run(true)}
      onStop={() => run(false)}
    />
  )
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 312, borderWidth: 1, padding: 12, gap: 10, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  small: { fontSize: 13, lineHeight: 18, flexShrink: 1 },
  iconButton: { width: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  dot: { width: 6, height: 6, borderRadius: 4 },
  sendIcon: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
  stem: { width: 2.2, height: 17, borderRadius: 2, position: 'absolute' },
  arrowHead: { width: 12, height: 12, borderTopWidth: 2.2, borderLeftWidth: 2.2, transform: [{ rotate: '45deg' }], top: 3, borderRadius: 1.5, position: 'absolute' },
  prompt: { height: 82, fontSize: 16, lineHeight: 22, padding: 6, textAlignVertical: 'top' },
  stop: { width: 14, height: 14, borderRadius: 3 },
})
