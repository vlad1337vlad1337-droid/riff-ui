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
// https://riffui.com/components/chat-message-actions/

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  const y = luminance(accent)
  return {
    accent, radius,
    onAccent: y > 0.179 ? '#000' : '#fff',
    selectionEdge: (dark ? y < 0.21 : y > 0.29)
      ? (dark ? '#c1c1c5' : '#606067') : 'transparent',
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

// Select the icon color and give pale accents a visible edge.
function luminance(hex: string) {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map(i => {
    const n = parseInt(hex.slice(i, i + 2), 16) / 255
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722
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

// Each glyph owns its animation. Toggling a bookmark must not replay the rating animation.
function ActionGlyph({ active, children }: { active: boolean; children: ReactNode }) {
  const reduced = useReducedMotion()
  const [scale] = useState(() => new Animated.Value(1))
  const previous = useRef(active)
  useEffect(() => {
    const changed = previous.current !== active
    previous.current = active
    if (!changed || !active || reduced) return scale.setValue(1)
    scale.setValue(0.82)
    const anim = Animated.timing(scale, {
      toValue: 1, duration: 165, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web',
    })
    anim.start()
    return () => anim.stop()
  }, [active, reduced, scale])
  return <Animated.View aria-hidden style={[s.center, { transform: [{ scale }] }]}>{children}</Animated.View>
}

export type Rating = 'up' | 'down' | null

export type ChatMessageActionsProps = Theme & {
  rating: Rating
  onRate: (rating: Rating) => void
  saved: boolean
  onSave: (saved: boolean) => void
}

export function ChatMessageActions({ rating, onRate, saved, onSave, ...theme }: ChatMessageActionsProps) {
  const c = palette(theme)
  const actions = [
    { label: 'Helpful', active: rating === 'up', run: () => onRate(rating === 'up' ? null : 'up') },
    { label: 'Not helpful', active: rating === 'down', run: () => onRate(rating === 'down' ? null : 'down') },
    { label: 'Save message', active: saved, run: () => onSave(!saved) },
  ]
  return (
    <View style={[s.actions, { backgroundColor: c.surface, borderRadius: c.radius + 6, borderColor: c.line }]}>
      {actions.map(({ label, active, run }, index) => {
        const color = active ? c.onAccent : c.text
        return (
          <Pressable
            key={label} role="button" accessibilityLabel={label} aria-pressed={active}
            onPress={run}
            style={({ pressed }) => [s.iconButton, {
              backgroundColor: active ? c.accent : pressed ? c.soft : 'transparent', borderRadius: c.radius,
              borderWidth: 1.5, borderColor: active ? c.selectionEdge : 'transparent',
              opacity: pressed ? 0.78 : 1, outlineColor: c.text, outlineOffset: 1,
            }]}
          >
            <ActionGlyph active={active}>
              {index === 0 && <View style={[s.check, { borderColor: color }]} />}
              {index === 1 && <>
                <View style={[s.strike, { backgroundColor: color, transform: [{ rotate: '45deg' }] }]} />
                <View style={[s.strike, { position: 'absolute', backgroundColor: color, transform: [{ rotate: '-45deg' }] }]} />
              </>}
              {index === 2 && (
                <View style={[s.bookmark, { borderColor: color }]}>
                  <View style={[s.edge, { backgroundColor: color, left: -2, transform: [{ rotate: '-31deg' }] }]} />
                  <View style={[s.edge, { backgroundColor: color, right: -2, transform: [{ rotate: '31deg' }] }]} />
                </View>
              )}
            </ActionGlyph>
          </Pressable>
        )
      })}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [rating, rate] = useState<Rating>('up')
  const [saved, save] = useState(false)
  return (
    <ChatMessageActions
      {...theme}
      rating={rating} onRate={rate}
      saved={saved} onSave={save}
    />
  )
}

const s = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  iconButton: { width: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  strike: { width: 16, height: 2, borderRadius: 2 },
  actions: { padding: 5, gap: 5, borderWidth: 1, flexDirection: 'row', alignSelf: 'center' },
  check: { width: 8, height: 15, borderRightWidth: 2, borderBottomWidth: 2, transform: [{ rotate: '45deg' }], marginBottom: 4 },
  bookmark: { width: 15, height: 17, borderWidth: 2, borderBottomWidth: 0, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  edge: { position: 'absolute', bottom: 1, width: 9, height: 2, borderRadius: 1 },
})
