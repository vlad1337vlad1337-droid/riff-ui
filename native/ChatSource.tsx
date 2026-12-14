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
// https://riffui.com/components/chat-source/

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

// Measure the natural height before expanding and keep the content mounted until collapse finishes.
function Details({ open, children }: { open: boolean; children: React.ReactNode }) {
  const reduced = useReducedMotion()
  const [mounted, mount] = useState(open)
  const [size, measure] = useState(0)
  const [height] = useState(() => new Animated.Value(0))
  const first = useRef(open)
  useEffect(() => {
    if (open && !mounted) { mount(true); return }
    const target = open ? size : 0
    if (reduced || first.current) {
      height.setValue(target)
      if (size || !open) first.current = false
      if (!open) mount(false)
      return
    }
    const anim = Animated.timing(height, {
      toValue: target, duration: open ? 205 : 145, easing: Easing.out(Easing.cubic), useNativeDriver: false,
    })
    anim.start(({ finished }) => { if (!open && finished) mount(false) })
    return () => anim.stop()
  }, [height, mounted, open, reduced, size])
  if (!mounted) return null
  return (
    <Animated.View aria-hidden={!open} pointerEvents={open ? 'auto' : 'none'}
      style={{ overflow: 'hidden', height: first.current && open ? undefined : height }}>
      <View onLayout={e => measure(Math.ceil(e.nativeEvent.layout.height))} style={{ flexShrink: 0 }}>
        {children}
      </View>
    </Animated.View>
  )
}

export type ChatSourceProps = Theme & {
  index: number
  title: string
  publisher: string
  excerpt: string
  onOpen?: () => void
}

export function ChatSource({ index, title, publisher, excerpt, onOpen, ...theme }: ChatSourceProps) {
  const c = palette(theme)
  const [open, toggle] = useState(false)
  return (
    <View style={[s.card, {
      backgroundColor: c.surface, borderColor: c.line, borderRadius: c.radius, padding: 11,
    }]}>
      <Pressable
        role="button" aria-expanded={open} onPress={() => toggle(v => !v)}
        style={[s.row, { minHeight: 46, gap: 10 }]}
      >
        <View style={[s.index, { borderRadius: Math.min(16, c.radius), backgroundColor: c.accent }]}>
          <Text style={[s.label, s.digits, { color: foreground(c.accent) }]}>{index}</Text>
        </View>
        <View style={[s.fill, { gap: 3 }]}>
          <Text style={[s.tiny, { color: c.muted }]}>{publisher}</Text>
          <Text style={[s.label, { color: c.text }]}>{title}</Text>
        </View>
        <View style={[s.arrow, { borderColor: c.muted, transform: [{ rotate: open ? '-45deg' : '135deg' }] }]} />
      </Pressable>
      <Details open={open}>
        <View style={{ paddingTop: 10 }}>
          <Text selectable style={[s.excerpt, { color: c.text, borderColor: c.accent }]}>{excerpt}</Text>
          {onOpen && (
            <Pressable role="button" onPress={onOpen} style={[s.row, { minHeight: 44, borderRadius: c.radius, outlineOffset: -2 }]}>
              <Text style={[s.label, { color: c.text }]}>Open document</Text>
            </Pressable>
          )}
        </View>
      </Details>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  return (
    <ChatSource
      {...theme}
      index={1}
      title="Motion principles"
      publisher="Studio handbook"
      excerpt="Keep transitions short. When reduced motion is enabled, show the final state immediately."
    />
  )
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 312, borderWidth: 1, padding: 12, gap: 0, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  fill: { flex: 1, minWidth: 0 },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  tiny: { fontSize: 12, fontWeight: '500', letterSpacing: -0.15, flexShrink: 1 },
  digits: { fontVariant: ['tabular-nums'] },
  arrow: { width: 8, height: 8, borderTopWidth: 2, borderRightWidth: 2, borderRadius: 1 },
  index: { minWidth: 32, minHeight: 32, paddingHorizontal: 6, justifyContent: 'center', alignItems: 'center' },
  excerpt: { fontSize: 14, lineHeight: 20, borderLeftWidth: 2, paddingLeft: 10, marginBottom: 4 },
})
