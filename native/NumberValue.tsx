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
// https://riffui.com/components/number-value/

import { useEffect, useMemo, useState } from 'react'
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

function card(c: ReturnType<typeof palette>): ViewStyle {
  return {
    width: '100%', maxWidth: 312, alignSelf: 'center', backgroundColor: c.surface,
    borderRadius: c.radius, borderColor: c.line, borderWidth: 1, padding: 16, gap: 14,
  }
}

export type NumberValueProps = Theme & {
  value: number
  label: string
  locale?: string
  digits?: number
  prefix?: string
  suffix?: string
}

export function NumberValue({
  value, label, locale = 'en-US', digits = 0, prefix = '', suffix = '', ...theme
}: NumberValueProps) {
  const c = palette(theme)
  const reduced = useReducedMotion()
  const [display, setDisplay] = useState(value)
  const [counter] = useState(() => new Animated.Value(value))
  useEffect(() => {
    if (reduced) {
      counter.setValue(value)
      setDisplay(value)
      return
    }
    const listener = counter.addListener(state => setDisplay(state.value))
    const animation = Animated.timing(counter, {
      toValue: value, easing: Easing.out(Easing.cubic), duration: 480, useNativeDriver: false,
    })
    animation.start()
    return () => { animation.stop(); counter.removeListener(listener) }
  }, [value, counter, reduced])
  const places = Math.min(6, Math.max(0, Math.floor(digits)))
  const format = useMemo(() => {
    const options = { minimumFractionDigits: places, maximumFractionDigits: places }
    try { return new Intl.NumberFormat(locale, options) }
    catch { return new Intl.NumberFormat('en-US', options) }
  }, [locale, places])
  const print = (n: number) => prefix + format.format(n) + suffix
  return (
    <View accessible accessibilityLabel={label + ' ' + print(value)} style={[card(c), { gap: 6 }]}>
      <View style={{ flexDirection: 'row', gap: 7, alignItems: 'center' }}>
        <View style={{ height: 8, width: 8, backgroundColor: c.accent, borderRadius: 4 }} />
        <Text style={{ color: c.muted, fontSize: 13, fontWeight: '500', flexShrink: 1 }}>{label}</Text>
      </View>
      <Text numberOfLines={1} adjustsFontSizeToFit style={{
        color: c.ink, fontVariant: ['tabular-nums'], fontSize: 34, letterSpacing: -1.6, fontWeight: '700',
      }}>{print(display)}</Text>
    </View>
  )
}

export function Example(theme: Theme = {}) {
  const [period, choose] = useState(0)
  const periods = ['Today', 'This week', 'This month']
  const c = palette(theme)
  return (
    <View style={{ width: '100%', maxWidth: 312, gap: 6 }}>
      <NumberValue {...theme} value={[1824, 9430, 38274][period]!} label="Unique listeners" />
      <View style={{ flexDirection: 'row' }}>
        {periods.map((text, i) => <Pressable key={text} role="button" aria-pressed={i === period}
          onPress={() => choose(i)} style={{ flex: 1, justifyContent: 'center', minHeight: 44 }}>
          <Text style={{ textAlign: 'center', color: period === i ? c.ink : c.muted, fontSize: 12, fontWeight: period === i ? '700' : '500' }}>{text}</Text>
          {period === i && <View style={{ backgroundColor: c.accent, width: 14, height: 3, borderRadius: 2, alignSelf: 'center', position: 'absolute', bottom: 1 }} />}
        </Pressable>)}
      </View>
    </View>
  )
}
