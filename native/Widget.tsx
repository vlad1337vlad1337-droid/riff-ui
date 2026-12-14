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
// https://riffui.com/components/widget/

import { useEffect, useRef, useState, type ReactNode } from 'react'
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
    opacity: amount.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1] }),
  }
}

function card(c: ReturnType<typeof palette>): ViewStyle {
  return {
    width: '100%', maxWidth: 312, alignSelf: 'center', backgroundColor: c.surface,
    borderRadius: c.radius, borderColor: c.line, borderWidth: 1, padding: 16, gap: 14,
  }
}

export type WidgetProps = Theme & {
  title: string
  value: string
  caption?: string
  children?: ReactNode
  action?: { label: string; press: () => void }
}

export function Widget({ title, value, caption, children, action, ...theme }: WidgetProps) {
  const c = palette(theme)
  const reveal = useReveal(value)
  return (
    <View style={card(c)}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
        <View aria-hidden style={{ height: 15, width: 4, borderRadius: 2, backgroundColor: c.accent }} />
        <Text style={{ color: c.ink, fontSize: 15, fontWeight: '600', flex: 1 }}>{title}</Text>
        {action && (
          <Pressable role="button" onPress={action.press} style={({ pressed }) => ({
            minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center', marginVertical: -8,
            opacity: pressed ? 0.75 : 1,
          })}>
            <Text style={{ color: c.ink, backgroundColor: c.soft, fontSize: 13, fontWeight: '600', paddingVertical: 7,
              paddingHorizontal: 10, borderRadius: Math.min(c.radius, 14), overflow: 'hidden' }}>{action.label}</Text>
          </Pressable>
        )}
      </View>
      <Animated.View style={reveal} accessibilityLiveRegion="polite">
        <Text style={{ color: c.ink, fontWeight: '700', letterSpacing: -1.6, fontSize: 36 }}>{value}</Text>
        {!!caption && <Text style={{ color: c.muted, fontSize: 13 }}>{caption}</Text>}
      </Animated.View>
      {children}
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [metric, set] = useState(true)
  const c = palette(theme)
  const format = (n: number) => Math.round(metric ? n : n * 1.8 + 32) + '°'
  return (
    <Widget {...theme} title="Lisbon" value={format(23)} caption="Sun through clouds"
      action={{ label: metric ? '°C' : '°F', press: () => set(!metric) }}>
      <View style={{ flexDirection: 'row', paddingTop: 12, borderTopWidth: 1, borderColor: c.line }}>
        {[23, 24, 24, 22, 21].map((temp, i) => (
          <View key={i} style={{ flex: 1, gap: 8, alignItems: 'center' }}>
            <Text style={{ color: c.muted, fontSize: 12 }}>{12 + i}h</Text>
            <View aria-hidden style={{ height: 22, width: 26 }}>
              <View style={{ borderRadius: 10, backgroundColor: c.accent, width: 18, height: 18 }} />
              {i !== 1 && <View style={{ position: 'absolute', backgroundColor: c.line, width: 21, height: 10, right: 0, bottom: 0, borderRadius: 6 }}>
                <View style={{ position: 'absolute', top: -4, left: 6, width: 11, height: 11, borderRadius: 6, backgroundColor: c.line }} />
              </View>}
            </View>
            <Text style={{ color: c.ink, fontSize: 13, fontWeight: '600' }}>{format(temp)}</Text>
          </View>
        ))}
      </View>
    </Widget>
  )
}
