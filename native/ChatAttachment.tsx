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
// https://riffui.com/components/chat-attachment/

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

export type ChatAttachmentProps = Theme & {
  name: string
  size: string
  preview?: string
  onRemove?: () => void
}

export function ChatAttachment({ name, size, preview, onRemove, ...theme }: ChatAttachmentProps) {
  const c = palette(theme)
  const [expanded, toggle] = useState(false)
  const extension = name.includes('.') ? name.split('.').pop()?.toUpperCase() : 'FILE'
  const file = (
    <View style={[s.row, { gap: 10 }]}>
      <View aria-hidden style={[s.paper, { borderRadius: Math.min(c.radius, 8), backgroundColor: c.accent }]}>
        <View style={[s.fold, { borderTopColor: c.surface }]} />
        <View style={[s.bar, { backgroundColor: foreground(c.accent) }]} />
        <View style={[s.bar, { backgroundColor: foreground(c.accent), width: 10 }]} />
      </View>
      <View style={[s.fill, { gap: 4 }]}>
        <Text style={[s.label, { color: c.text }]} numberOfLines={1} ellipsizeMode="middle">{name}</Text>
        <Text style={[s.tiny, { color: c.muted }]} numberOfLines={1}>{extension} · {size}</Text>
      </View>
      {!!preview && <View style={[s.arrow, {
        borderColor: c.muted, transform: [{ rotate: expanded ? '-45deg' : '135deg' }],
      }]} />}
    </View>
  )
  return (
    <View style={[s.card, {
      paddingRight: onRemove ? 4 : 15, backgroundColor: c.surface, borderRadius: c.radius, borderColor: c.line,
    }]}>
      <View style={[s.row, { gap: 4 }]}>
        {preview ? (
          <Pressable
            role="button" aria-expanded={expanded} onPress={() => toggle(current => !current)}
            style={[s.fill, { minHeight: 44, justifyContent: 'center' }]}
          >{file}</Pressable>
        ) : <View style={s.fill}>{file}</View>}
        {onRemove && (
          <Pressable
            role="button" accessibilityLabel={'Remove ' + name} onPress={onRemove}
            style={({ pressed }) => [s.iconButton, { opacity: pressed ? 0.6 : 1 }]}
          >
            <View style={[s.mark, { backgroundColor: c.soft }]}>
              <View style={[s.cross, { backgroundColor: c.text, transform: [{ rotate: '45deg' }] }]} />
              <View style={[s.cross, { position: 'absolute', backgroundColor: c.text, transform: [{ rotate: '-45deg' }] }]} />
            </View>
          </Pressable>
        )}
      </View>
      <Details open={expanded && !!preview}>
        <Text selectable style={[s.small, { color: c.text, marginRight: 8, paddingTop: 10 }]}>{preview}</Text>
      </Details>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const c = palette(theme)
  const [attached, setAttached] = useState(true)
  const note = 'Show saved addresses above the delivery form.'
  return attached ? (
    <ChatAttachment
      {...theme}
      name="Brief.md"
      size={note.length + ' B'}
      preview={note}
      onRemove={() => setAttached(false)}
    />
  ) : (
    <Pressable
      role="button" onPress={() => setAttached(true)}
      style={{ backgroundColor: c.surface, padding: 14, borderRadius: c.radius }}
    >
      <Text style={{ color: c.text }}>Attach Brief.md</Text>
    </Pressable>
  )
}

const s = StyleSheet.create({
  card: { width: '100%', maxWidth: 312, borderWidth: 1, padding: 12, gap: 0, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  fill: { flex: 1, minWidth: 0 },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: -0.25, flexShrink: 1 },
  small: { fontSize: 13, lineHeight: 18, flexShrink: 1 },
  tiny: { fontSize: 12, fontWeight: '500', letterSpacing: -0.15, flexShrink: 1 },
  iconButton: { width: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  arrow: { width: 8, height: 8, borderTopWidth: 2, borderRightWidth: 2, borderRadius: 1 },
  mark: { width: 19, height: 19, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  cross: { height: 1.8, width: 11, borderRadius: 1 },
  paper: { width: 33, height: 40, paddingBottom: 9, paddingLeft: 8, justifyContent: 'flex-end', gap: 4 },
  fold: { position: 'absolute', top: 0, right: 0, width: 0, height: 0, borderTopWidth: 10, borderLeftWidth: 10, borderLeftColor: 'rgba(0,0,0,0.2)' },
  bar: { width: 16, height: 2, borderRadius: 1 },
})
