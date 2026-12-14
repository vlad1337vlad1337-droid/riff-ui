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
// https://riffui.com/components/approval-card/

import * as React from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native'

type Theme = { accent?: string; dark?: boolean; radius?: number }

// Preserve the chosen hue while keeping small marks distinct from their background.
function markColor(hex: string, dark: boolean) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex
  const rgb = [1, 3, 5].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  const y = 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!
  const limit = dark ? 0.23 : 0.25
  if (dark ? y >= limit : y <= limit) return hex
  return '#' + rgb.map(c => {
    const v = dark ? c + (1 - c) * (limit - y) / (1 - y) : c * limit / y
    const srgb = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055
    return Math.round(255 * srgb).toString(16).padStart(2, '0')
  }).join('')
}

function colors({ accent = '#ff5425', dark = false, radius = 14 }: Theme) {
  return {
    accent: markColor(accent, dark), radius, dark,
    ink: dark ? '#fafafa' : '#171717',
    muted: dark ? '#bcbcbc' : '#636367',
    surface: dark ? '#202020' : '#fff',
    soft: dark ? '#363639' : '#f1f1f3',
    line: dark ? '#424245' : '#e5e5e7',
  }
}

function useReducedMotion() {
  const [reduced, setReduced] = React.useState(true)
  React.useEffect(() => {
    if (Platform.OS === 'web') {
      type Media = {
        matches: boolean
        addEventListener?: (name: string, fn: () => void) => void
        removeEventListener?: (name: string, fn: () => void) => void
      }
      const media = (globalThis as { matchMedia?: (query: string) => Media })
        .matchMedia?.('(prefers-reduced-motion: reduce)')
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
    let live = true
    const update = (value: boolean) => { if (live) setReduced(value) }
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', update)
    AccessibilityInfo.isReduceMotionEnabled().then(update, () => update(true))
    return () => { live = false; sub.remove() }
  }, [])
  return reduced
}

function useTween(value: number, duration = 180, layout = false) {
  const reduced = useReducedMotion()
  const [mix] = React.useState(() => new Animated.Value(value))
  React.useEffect(() => {
    if (reduced) {
      mix.setValue(value)
      return
    }
    const transition = Animated.timing(mix, {
      toValue: value, duration, easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web' && !layout,
    })
    transition.start()
    return () => transition.stop()
  }, [value, mix, duration, reduced, layout])
  return mix
}

export type ApprovalCardProps = Theme & {
  fit?: boolean
  title: string
  description: string
  resource?: string
  decision?: 'allow' | 'deny' | null
  onDecision: (choice: 'allow' | 'deny') => void
}

export function ApprovalCard({ title, description, resource, decision, onDecision, fit=false, ...theme }: ApprovalCardProps) {
  const c = colors(theme)
  const reveal = useTween(decision ? 1 : 0)
  return (
    <View style={[styles.card, fit&&{maxWidth:'100%'}, { backgroundColor: c.surface, borderRadius: c.radius, borderColor: c.line }]}>
      <View style={styles.heading}>
        <View aria-hidden style={[styles.lock, { borderColor: c.accent }]}>
          <View style={[styles.arc, { borderColor: c.accent }]} />
          <View style={[styles.key, { backgroundColor: c.ink }]} />
        </View>
        <Text style={{ color: c.muted, fontSize: 13, fontWeight: '500' }}>Permission request</Text>
      </View>
      <Text style={[styles.title, { color: c.ink }]}>{title}</Text>
      <Text style={[styles.description, { color: c.muted }]}>{description}</Text>
      {resource && (
        <View style={{ backgroundColor: c.soft, borderRadius: Math.max(0, c.radius - 6), padding: 9 }}>
          <Text style={[styles.file, { color: c.ink }]} numberOfLines={1} ellipsizeMode="middle">{resource}</Text>
        </View>
      )}
      {decision ? (
        <Animated.View style={[styles.result, {
          backgroundColor: c.soft, borderRadius: c.radius,
          opacity: reveal.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }),
        }]}>
          <Text role="status" style={[styles.choice, { color: c.ink }]}>{decision === 'allow' ? 'Allowed' : 'Denied'}</Text>
        </Animated.View>
      ) : (
        <View style={styles.actions}>
          {(['deny', 'allow'] as const).map(choice => (
            <Pressable
              key={choice} role="button" onPress={() => onDecision(choice)}
              style={({ pressed }) => [styles.result, {
                flex: 1, backgroundColor: choice === 'allow' ? c.ink : c.soft, borderRadius: c.radius,
                opacity: pressed ? 0.8 : 1, outlineColor: c.ink,
              }]}
            >
              <Text style={[styles.choice, { color: choice === 'allow' ? c.surface : c.ink }]}>
                {choice === 'allow' ? 'Allow' : 'Deny'}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [decision, choose] = React.useState<'allow' | 'deny' | null>(null)
  return (
    <View style={{ alignItems: 'center', width: '100%' }}>
      <ApprovalCard {...theme} title="Read this file?" resource="notes.md"
        description="Read only, for this session." decision={decision} onDecision={choose} />
      <View style={{ minHeight: 44 }}>
        {decision && <Pressable role="button" onPress={() => choose(null)} style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text style={{ color: colors(theme).ink, fontWeight: '600' }}>Reset preview</Text>
        </Pressable>}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  card: { width: '100%', maxWidth: 292, padding: 16, borderWidth: 1, gap: 10 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 3 },
  lock: { width: 15, height: 12, marginTop: 4, alignItems: 'center', justifyContent: 'center', borderRadius: 3, borderWidth: 2 },
  arc: { width: 9, height: 8, borderTopLeftRadius: 5, borderTopRightRadius: 5, borderWidth: 2, position: 'absolute', top: -8 },
  key: { width: 2, height: 4, borderRadius: 1 },
  title: { fontSize: 18, fontWeight: '600', letterSpacing: -0.5 },
  description: { marginTop: -6, fontSize: 14, lineHeight: 20 },
  file: { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', fontSize: 13 },
  actions: { flexDirection: 'row', gap: 8 },
  result: { minHeight: 46, justifyContent: 'center', alignItems: 'center' },
  choice: { fontSize: 14, fontWeight: '600' },
})
