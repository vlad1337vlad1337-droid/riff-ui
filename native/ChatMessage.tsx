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
// https://riffui.com/components/chat-message/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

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

// Keep the surrounding controls steady while text wraps or list items change.
function AutoHeight({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion()
  const [height] = useState(() => new Animated.Value(0))
  const [size, setSize] = useState<number>()
  const ready = useRef(false)
  useEffect(() => {
    if (size === undefined) return
    if (reduced || !ready.current) {
      height.setValue(size)
      ready.current = true
      return
    }
    const animation = Animated.timing(height, {
      toValue: size, duration: 190, easing: Easing.out(Easing.cubic), useNativeDriver: false,
    })
    animation.start()
    return () => animation.stop()
  }, [height, size, reduced])
  return (
    <Animated.View style={{ overflow: 'hidden', height: ready.current ? height : undefined }}>
      <View style={{ flexShrink: 0 }} onLayout={e => setSize(Math.ceil(e.nativeEvent.layout.height))}>
        {children}
      </View>
    </Animated.View>
  )
}

export type ChatMessageProps = Theme & {
  fit?: boolean
  text: string
  author: string
  sender?: 'assistant' | 'user'
  time?: string
  previewLength?: number
}

export function ChatMessage({
  text, author, sender = 'assistant', time, previewLength = 170, fit=false, ...theme
}: ChatMessageProps) {
  const c = palette(theme)
  const mine = sender === 'user'
  const ink = mine ? foreground(c.accent) : c.text
  const [expanded, toggle] = useState(false)
  const reveal = useReveal(expanded)
  const points = Array.from(text)
  const long = points.length > previewLength
  const excerpt = points.slice(0, Math.max(1, previewLength)).join('')
  const space = excerpt.lastIndexOf(' ')
  const cut = space > excerpt.length * 0.6 && points[previewLength] !== ' ' ? excerpt.slice(0, space) : excerpt
  const visible = long && !expanded ? cut.trimEnd() + '…' : text
  return (
    <View style={[s.root,fit&&{maxWidth:'100%'}]}>
      <View style={[s.message, {
        backgroundColor: mine ? c.accent : c.surface, borderRadius: c.radius + 3,
        borderBottomLeftRadius: mine ? c.radius : 5, borderBottomRightRadius: mine ? 5 : c.radius,
        borderColor: mine ? c.accent : c.line, alignSelf: mine ? 'flex-end' : 'flex-start',
        paddingBottom: long ? 2 : 14, width: long || fit ? '100%' : undefined,
      }]}>
        <View style={[s.row, { gap: 7 }]}>
          {!mine && (
            <View aria-hidden style={[s.row, { gap: 2 }]}>
              {[8, 15, 11].map(height =>
                <View key={height} style={{ width: 3, height, borderRadius: 2, backgroundColor: c.accent }} />
              )}
            </View>
          )}
          <Text style={[s.label, s.fill, { color: ink }]}>{author}</Text>
          {!!time && <Text style={[s.tiny, { color: mine ? ink : c.muted }]}>{time}</Text>}
        </View>
        <AutoHeight>
          <Animated.Text selectable style={[s.copy, reveal, { color: ink }]}>{visible}</Animated.Text>
        </AutoHeight>
        {long && (
          <Pressable
            role="button" aria-expanded={expanded} onPress={() => toggle(v => !v)}
            style={[s.row, { minHeight: 44, gap: 9 }]}
          >
            <Text style={[s.label, { color: ink }]}>{expanded ? 'Show less' : 'Read more'}</Text>
            <View style={[s.arrow, { borderColor: ink, transform: [{ rotate: expanded ? '-45deg' : '135deg' }] }]} />
          </Pressable>
        )}
      </View>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  return (
    <ChatMessage
      {...theme}
      author="Assistant"
      time="10:24"
      previewLength={69}
      text="Start with a short walk along the river, then stop for coffee near the old market. The gallery opens at eleven."
    />
  )
}

const s = StyleSheet.create({
  root: { width: '100%', maxWidth: 286, gap: 8, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  fill: { flex: 1, minWidth: 0 },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  tiny: { fontSize: 12, fontWeight: '500', letterSpacing: -0.15, flexShrink: 1 },
  arrow: { width: 8, height: 8, borderTopWidth: 2, borderRightWidth: 2, borderRadius: 1 },
  message: { maxWidth: '100%', padding: 14, gap: 7, borderWidth: 1 },
  copy: { fontSize: 15, lineHeight: 21, letterSpacing: -0.15 },
})
