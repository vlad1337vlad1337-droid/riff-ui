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

// Category: Navigation
// https://riffui.com/components/floating-toc/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, Text, View } from 'react-native'
import type { ViewStyle } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

function palette({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent, radius, dark,
    ink: dark ? '#fbfbfb' : '#171717',
    muted: dark ? '#bcbcc2' : '#656568',
    surface: dark ? '#202022' : '#fff',
    soft: dark ? '#333335' : '#f3f3f5',
    line: dark ? '#3d3d40' : '#e8e8eb',
  }
}

function inkOn(hex: string) {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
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
  const [amount] = useState(() => new Animated.Value(1))
  const prior = useRef(key)
  useEffect(() => {
    const changed = prior.current !== key
    prior.current = key
    if (reduced || !changed) {
      amount.setValue(1)
      return
    }
    amount.setValue(0)
    const anim = Animated.timing(amount, {
      toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web',
    })
    anim.start()
    return () => anim.stop()
  }, [amount, key, reduced])
  return {
    opacity: amount.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
    transform: [{ translateY: amount.interpolate({ inputRange: [0, 1], outputRange: [5, 0] }) }],
  }
}

function card(c: ReturnType<typeof palette>): ViewStyle {
  return {
    width: '100%', maxWidth: 312, alignSelf: 'center', backgroundColor: c.surface,
    borderRadius: c.radius, borderColor: c.line, borderWidth: 1, padding: 16, gap: 14,
  }
}

export type FloatingTOCProps = Theme & {
  sections: readonly string[]
  selected: number
  onSelect: (index: number) => void
}

export function FloatingTOC({ sections, selected, onSelect, ...theme }: FloatingTOCProps) {
  const c = palette(theme)
  const [open, toggle] = useState(false)
  const reveal = useReveal(open)
  const keyboard = Platform.OS === 'web' ? {
    onKeyDown: (e: { key: string }) => { if (e.key === 'Escape') toggle(false) },
  } : {}
  if (!sections.length) return null
  return (
    <View {...keyboard} style={[{
      width: '100%', maxWidth: 312, borderRadius: c.radius, backgroundColor: c.ink, padding: 5,
      boxShadow: "0 4px 8px rgba(0,0,0,0.12)",
    }]}>
      <Pressable role="button" aria-expanded={open} accessibilityHint="Toggle section index" onPress={() => toggle(v => !v)}
        style={{ minHeight: 44, paddingHorizontal: 10, alignItems: 'center', flexDirection: 'row', gap: 12 }}>
        <View aria-hidden style={{ gap: 3 }}>
          {[16, 11, 14].map(n => <View key={n} style={{ width: n, height: 2, borderRadius: 2, backgroundColor: c.surface }} />)}
        </View>
        <Text style={{ color: c.surface, flex: 1, fontWeight: '600', fontSize: 14 }}>{open ? 'On this page' : sections[selected]}</Text>
        <Text style={{ color: c.surface, fontSize: 13 }}>{selected + 1} / {sections.length}</Text>
      </Pressable>
      {open && <Animated.View style={[reveal, { backgroundColor: c.ink, borderRadius: c.radius, padding: 5,
        position: 'absolute', left: 0, right: 0, bottom: '100%', marginBottom: 6,
      }]}>
        {sections.map((title, i) => (
        <Pressable key={i} role="button" aria-pressed={i === selected} onPress={() => { onSelect(i); toggle(false) }}
          style={({ pressed }) => ({
            minHeight: 44, paddingHorizontal: 11, borderRadius: c.radius * 0.8, justifyContent: 'center',
            backgroundColor: i === selected ? c.accent : 'transparent', opacity: pressed ? 0.8 : 1,
          })}>
          <Text style={{ color: i === selected ? inkOn(c.accent) : c.surface, fontSize: 14 }}>{title}</Text>
        </Pressable>
        ))}
      </Animated.View>}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [index, setIndex] = useState(1)
  const c = palette(theme)
  const chapters = ['Introduction', 'Spacing', 'Typography']
  const notes = [
    'Start with a single column. Let content set the height of each block.',
    'Use a four-point grid. Leave room around actions to avoid stray taps.',
    'Set a clear reading order. Give captions enough contrast in both themes.',
  ]
  return (
    <View style={[card(c), { padding: 12, minHeight: 226, justifyContent: 'space-between' }]}>
      <Text style={{ color: c.ink, fontWeight: '700', letterSpacing: -0.8, fontSize: 23 }}>{chapters[index]}</Text>
      <Text style={{ color: c.muted, fontSize: 14, lineHeight: 20 }}>{notes[index]}</Text>
      <FloatingTOC {...theme} sections={chapters} selected={index} onSelect={setIndex} />
    </View>
  )
}
