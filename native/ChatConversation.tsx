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
// https://riffui.com/components/chat-conversation/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'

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

export type ChatEntry = { id: string; sender: 'user' | 'assistant'; text: string }

function SendIcon({ color }: { color: string }) {
  return (
    <View aria-hidden style={s.sendIcon}>
      <View style={[s.stem, { backgroundColor: color }]} />
      <View style={[s.arrowHead, { borderColor: color }]} />
    </View>
  )
}

export type ChatConversationProps = Theme & {
  fit?: boolean
  height?: number
  messages: readonly ChatEntry[]
  onSend: (text: string) => void
  placeholder?: string
  disabled?: boolean
}

export function ChatConversation({
  messages, onSend, placeholder = 'Message', disabled = false, fit=false, height=132, ...theme
}: ChatConversationProps) {
  const c = palette(theme)
  const list = useRef<ScrollView>(null)
  const [draft, setDraft] = useState('')
  const [focused, focus] = useState(false)
  const reduced = useReducedMotion()
  const canSend = !disabled && Boolean(draft.trim())
  function send() {
    if (!canSend) return
    onSend(draft.trim())
    setDraft('')
  }
  return (
    <View style={[s.card, {
      backgroundColor: c.surface, borderRadius: c.radius + 6, borderColor: c.line, padding: fit?15:9, maxWidth:fit?'100%':312,
    }]}>
      <ScrollView
        ref={list} nestedScrollEnabled keyboardShouldPersistTaps="handled"
        tabIndex={0} role="log" accessibilityLabel="Conversation"
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: !reduced })}
        style={{ height, flexGrow: 0 }}
        contentContainerStyle={{ gap: 8, paddingVertical: 2, flexGrow:1, justifyContent: fit?'flex-start':'flex-end' }}
      >
        {messages.length === 0 && <Text style={[s.small, { color: c.muted }]}>Start the conversation.</Text>}
        {messages.map((message, index) => {
          const mine = message.sender === 'user'
          return (
            <View
              key={message.id}
              style={[s.bubble, {
                alignSelf: mine ? 'flex-end' : 'flex-start',
                backgroundColor: mine ? c.accent : c.soft, borderRadius: c.radius,
                maxWidth:fit?'80%':'88%',
                borderBottomRightRadius: mine ? 4 : c.radius,
                borderBottomLeftRadius: mine ? c.radius : 4,
              }]}
            >
              <Text
                accessibilityLiveRegion={index === messages.length - 1 ? 'polite' : 'none'}
                selectable style={[s.copy, { color: mine ? foreground(c.accent) : c.text }]}
              >{message.text}</Text>
            </View>
          )
        })}
      </ScrollView>
      <View style={[s.inputRow, {
        boxShadow: focused ? (theme.dark ? '0 0 0 3px rgba(255,255,255,0.17)' : '0 0 0 3px rgba(22,22,25,0.10)') : 'none',
        padding: 2, borderColor: focused ? c.focus : c.input, borderRadius: c.radius + 3,
      }]}>
        <TextInput
          accessibilityLabel="New message" value={draft} onChangeText={setDraft}
          onFocus={() => focus(true)} onBlur={() => focus(false)}
          placeholder={placeholder} placeholderTextColor={c.muted}
          returnKeyType="send" onSubmitEditing={send} editable={!disabled}
          underlineColorAndroid="transparent"
          style={[s.input, { minHeight: 44, paddingHorizontal: 10, color: c.text, borderRadius: c.radius, outlineWidth: 0 }]}
        />
        <Pressable
          role="button" accessibilityLabel="Send message"
          disabled={!canSend} onPress={send}
          style={({ pressed }) => [s.iconButton, { opacity: pressed ? 0.65 : 1 }]}
        >
          <View style={[s.send, { backgroundColor: canSend ? c.accent : c.soft }]}>
            <SendIcon color={canSend ? foreground(c.accent) : c.muted} />
          </View>
        </Pressable>
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [thread, setThread] = useState<ChatEntry[]>([
    { id: '1', sender: 'user', text: 'When is the review?' },
    { id: '2', sender: 'assistant', text: 'Thursday at 10 AM in Studio A.' },
  ])
  return (
    <ChatConversation
      {...theme}
      messages={thread}
      onSend={text => setThread(items => [
        ...items, { id: String(items.length + 1), sender: 'user', text },
      ])}
    />
  )
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 312, borderWidth: 1, padding: 12, gap: 10, alignSelf: 'center' },
  small: { fontSize: 13, lineHeight: 18, flexShrink: 1 },
  inputRow: { minHeight: 50, borderWidth: 1, flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, minWidth: 0, minHeight: 48, paddingVertical: 10, paddingHorizontal: 12, fontSize: 16 },
  iconButton: { width: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  sendIcon: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
  stem: { width: 2.2, height: 17, borderRadius: 2, position: 'absolute' },
  arrowHead: { width: 12, height: 12, borderTopWidth: 2.2, borderLeftWidth: 2.2, transform: [{ rotate: '45deg' }], top: 3, borderRadius: 1.5, position: 'absolute' },
  bubble: { maxWidth: '88%', paddingVertical: 9, paddingHorizontal: 12 },
  copy: { fontSize: 14, lineHeight: 20, letterSpacing: -0.1 },
  send: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
})
