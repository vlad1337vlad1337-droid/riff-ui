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

// Category: Display
// https://riffui.com/components/accordion/

import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Platform, Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }
type Item = { title: string; content: string }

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

function useTransition(target: number, reduced: boolean) {
  const [progress] = useState(() => new Animated.Value(target))
  const last = useRef(target)
  useEffect(() => {
    const changed = last.current !== target
    last.current = target
    if (!changed || reduced) return progress.setValue(target)
    const animation = Animated.timing(progress, {
      toValue: target, duration: 230, easing: Easing.out(Easing.cubic), useNativeDriver: false,
    })
    animation.start()
    return () => animation.stop()
  }, [target, reduced, progress])
  return progress
}

export type AccordionProps = Theme & {
  items: readonly Item[]
  defaultOpen?: number
  onChange?: (index: number | null) => void
}

type RowProps = Item & {
  expanded: boolean
  reduced: boolean
  onPress: () => void
} & Required<Theme>

function Row({ title, content, expanded, reduced, onPress, dark, accent, radius }: RowProps) {
  const color = dark ? '#fafafa' : '#171717'
  const progress = useTransition(expanded ? 1 : 0, reduced)
  const [height, setHeight] = useState<number>()
  const rotate = progress.interpolate({ inputRange: [0, 1], outputRange: ['45deg', '225deg'] })
  const reveal = height === undefined
    ? expanded ? undefined : 0
    : progress.interpolate({ inputRange: [0, 1], outputRange: [0, height] })

  return (
    <View style={[styles.item, {
      backgroundColor: dark ? '#252528' : '#f5f5f6', borderRadius: radius,
    }]}>
      <Pressable
        role="button"
        accessibilityLabel={title}
        aria-expanded={expanded}
        onPress={onPress}
        style={({ pressed }) => [styles.header, { outlineColor: color, borderRadius: radius * 0.65, outlineOffset: 1 }, { opacity: pressed ? 0.65 : 1 }]}
      >
        <Text style={[styles.title, { color }]}>{title}</Text>
        <Animated.View style={[styles.chevron, {
          borderColor: expanded ? accent : color, transform: [{ rotate }],
        }]} />
      </Pressable>
      <Animated.View
        aria-hidden={!expanded}
        importantForAccessibility={expanded ? 'auto' : 'no-hide-descendants'}
        style={{ overflow: 'hidden', height: reveal, opacity: progress }}
      >
        <Text
          onLayout={event => setHeight(event.nativeEvent.layout.height)}
          style={[styles.content, { color: dark ? '#c1c1c6' : '#57575e' }]}
        >
          {content}
        </Text>
      </Animated.View>
    </View>
  )
}

export function Accordion({
  items, defaultOpen, onChange, accent = '#ff5425', dark = false, radius = 14,
}: AccordionProps) {
  const [open, setOpen] = useState<number | null>(defaultOpen ?? null)
  const reduced = useReducedMotion()
  return (
    <View style={styles.group}>
      {items.map((item, index) => (
        <Row
          key={item.title}
          {...item}
          expanded={open === index}
          reduced={reduced}
          dark={dark}
          accent={accent}
          radius={radius}
          onPress={() => {
            const next = open === index ? null : index
            setOpen(next)
            onChange?.(next)
          }}
        />
      ))}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  return (
    <View style={styles.example}>
      <Accordion
        {...theme}
        defaultOpen={0}
        items={[
          { title: 'Is it free?', content: 'Yes. Copy the code and adapt it for your app.' },
          { title: 'Can I use Expo?', content: 'Yes. Drop the TSX file into your Expo project.' },
        ]}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  group: { gap: 6 },
  item: { paddingHorizontal: 15 },
  header: {
    minHeight: 48, paddingVertical: 10, flexDirection: 'row', gap: 10,
    alignItems: 'center', justifyContent: 'space-between',
  },
  title: { flexShrink: 1, fontSize: 15, fontWeight: '600', letterSpacing: -0.3 },
  chevron: { width: 8, height: 8, marginHorizontal: 4, borderRightWidth: 1.8, borderBottomWidth: 1.8 },
  content: { flexShrink: 0, paddingBottom: 14, fontSize: 14, lineHeight: 19 },
  example: { width: 258, maxWidth: '100%', minHeight: 162 },
})
