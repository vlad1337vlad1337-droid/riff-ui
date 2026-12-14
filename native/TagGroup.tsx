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
// https://riffui.com/components/tag-group/

import * as React from 'react'
import { AccessibilityInfo, Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

type TouchState = { pressed: boolean; hovered?: boolean }
type Theme = { accent?: string; dark?: boolean; radius?: number }

function colors({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent, radius, dark,
    ink: dark ? '#fafafa' : '#171717',
    muted: dark ? '#bcbcbc' : '#636367',
    surface: dark ? '#202020' : '#fff',
    soft: dark ? '#363639' : '#f1f1f3',
    line: dark ? '#424245' : '#e5e5e7',
  }
}

function inkOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? '#000' : '#fff'
}

// Access the platform preference after mount so SSR and the first render match.
function useReducedMotion() {
  const [reduced, setReduced] = React.useState(true)
  React.useEffect(() => {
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

function useSpring(target: number, reduced: boolean) {
  const [position] = React.useState(() => new Animated.Value(target))
  const last = React.useRef(target)
  React.useEffect(() => {
    const changed = last.current !== target
    last.current = target
    if (!changed || reduced) return position.setValue(target)
    const animation = Animated.spring(position, {
      toValue: target, stiffness: 390, damping: 27, mass: 0.76, overshootClamping: true,
      useNativeDriver: Platform.OS !== 'web',
    })
    animation.start()
    return () => animation.stop()
  }, [target, reduced, position])
  return position
}


function TagMark({ selected, ink, reduced }: { selected: boolean; ink: string; reduced: boolean }) {
  const phase = useSpring(selected ? 1 : 0, reduced)
  return (
    <View aria-hidden style={styles.mark}>
      <Animated.View style={{position: 'absolute', opacity: phase, transform: [{ scale: phase }]}}>
        <View style={[styles.check, { borderColor: ink }]} />
      </Animated.View>
      <Animated.View style={[styles.mark, {opacity: Animated.subtract(1, phase)}]}>
        <View style={[styles.bar, {backgroundColor: ink}]} />
        <View style={[styles.bar, {backgroundColor: ink, transform: [{rotate: '90deg'}]}]} />
      </Animated.View>
    </View>
  )
}

export type TagGroupProps = Theme & {
  label: string
  tags: readonly string[]
  value: readonly string[]
  onChange: (selected: string[]) => void
  onRemove?: (tag: string) => void
}

export function TagGroup({ label, tags, value, onChange, onRemove, ...theme }: TagGroupProps) {
  const c = colors(theme)
  const reduced = useReducedMotion()
  return (
    <View role="group" accessibilityLabel={label} style={styles.group}>
      {tags.map(tag => {
        const selected = value.includes(tag)
        const fill = selected ? c.accent : c.surface
        const ink = selected ? inkOn(c.accent) : c.ink
        return (
          <View key={tag} style={[styles.tag, {
            backgroundColor: fill, borderRadius: c.radius * 1.6, borderColor: selected ? fill : c.line,
          }]}>
            <Pressable
              role="button" accessibilityLabel={tag} accessibilityState={{ selected }}
              {...(Platform.OS === 'web' ? { 'aria-pressed': selected } : {})}
              onPress={() => onChange(selected ? value.filter(s => s !== tag) : [...value, tag])}
              style={({ pressed, hovered }: TouchState) => [styles.select, {
                opacity: pressed ? 0.7 : hovered ? 0.86 : 1, paddingRight: onRemove ? 3 : 10,
                borderRadius: c.radius, outlineOffset: -3, outlineColor: ink,
              }]}
            >
              {!onRemove && <TagMark selected={selected} reduced={reduced} ink={ink} />}
              <Text style={{ color: ink, fontSize: 14, fontWeight: '600', flexShrink: 1 }}>{tag}</Text>
            </Pressable>
            {onRemove && (
              <Pressable
                role="button" accessibilityLabel={'Remove ' + tag} onPress={() => onRemove(tag)}
                style={[styles.close, { outlineColor: ink, outlineOffset: -4 }]}
              >
                {[-45, 45].map(deg => <View key={deg} style={[styles.line, {
                  backgroundColor: ink, transform: [{ rotate: deg + 'deg' }],
                }]} />)}
              </Pressable>
            )}
          </View>
        )
      })}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [picked, set] = React.useState<string[]>(['Jazz', 'Soul'])
  return (
    <View style={{ width: '100%', maxWidth: 275, gap: 12 }}>
      <Text role="status" style={{ color: colors(theme).muted, fontSize: 14, textAlign: 'center' }}>
        Genres selected · {picked.length}
      </Text>
      <TagGroup {...theme} label="Genres" tags={['Jazz', 'Indie', 'Pop', 'Soul', 'House']} value={picked} onChange={set} />
    </View>
  )
}

const styles = StyleSheet.create({
  group: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  tag: { flexDirection: 'row', alignItems: 'center', maxWidth: '100%', borderWidth: 1 },
  select: { minHeight: 38, minWidth: 44, paddingLeft: 10, flexDirection: 'row', gap: 5, alignItems: 'center', justifyContent: 'center', flexShrink: 1 },
  mark: { width: 11, height: 13, justifyContent: 'center', alignItems: 'center' },
  bar: { position: 'absolute', width: 10, height: 1.7, borderRadius: 2 },
  check: { width: 10, height: 6, marginTop: -2, borderLeftWidth: 1.7, borderBottomWidth: 1.7, transform: [{ rotate: '-45deg' }] },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22 },
  line: { position: 'absolute', width: 12, height: 1.7, borderRadius: 2 },
})
