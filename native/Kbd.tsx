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
// https://riffui.com/components/kbd/

import { useEffect, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, Text, View } from 'react-native'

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

function useTween(value: number, duration = 220) {
  const reduced = useReducedMotion()
  const [mix] = useState(() => new Animated.Value(value))
  useEffect(() => {
    if (reduced) {
      mix.setValue(value)
      return
    }
    const animation = Animated.timing(mix, {
      toValue: value, duration, easing: Easing.out(Easing.cubic), useNativeDriver: false,
    })
    animation.start()
    return () => animation.stop()
  }, [value, duration, mix, reduced])
  return mix
}

export type KbdProps = Theme & {
  keys: readonly string[]
  label: string
  onPress?: () => void
}

export function Kbd({ keys, label, onPress, ...theme }: KbdProps) {
  const c = palette(theme)
  const [down, setDown] = useState(false)
  const travel = useTween(down ? 3 : 0, 100)
  const caps = (
    <Animated.View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center', transform: [{ translateY: travel }] }}>
      {keys.map((key, index) => {
        const active = down && index === keys.length - 1
        return (
          <View key={index} style={{
            borderWidth: 1, borderBottomWidth: 4, paddingHorizontal: 10, paddingVertical: 6,
            minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center',
            borderRadius: c.radius * 0.7, borderColor: c.line, backgroundColor: active ? c.accent : c.surface,
          }}>
            <Text style={{ color: active ? inkOn(c.accent) : c.ink, fontWeight: '600', fontSize: 17 }}>{key}</Text>
          </View>
        )
      })}
    </Animated.View>
  )
  const name = label + ', ' + keys.join(' ')
  if (!onPress) return <View accessible accessibilityLabel={name}>{caps}</View>
  return (
    <Pressable role="button" accessibilityHint={label} onPress={onPress}
      onPressIn={() => setDown(true)} onPressOut={() => setDown(false)}>
      {caps}
    </Pressable>
  )
}

export function Example(theme: Theme = {}) {
  const [grid, setGrid] = useState(true)
  const c = palette(theme)
  return (
    <View style={{ alignItems: 'center', gap: 12, width: '100%' }}>
      <View aria-hidden style={{ width: 96, minHeight: 68, alignContent: 'center', gap: 4, flexDirection: 'row', flexWrap: 'wrap' }}>
        {Array.from({ length: 6 }, (_, i) => <View key={i} style={{
          width: grid ? 29 : 96, height: grid ? 29 : 8, borderRadius: 5, backgroundColor: i === 1 ? c.accent : c.ink,
        }} />)}
      </View>
      <Text aria-live="polite" style={{ color: c.muted, fontSize: 14 }}>{grid ? 'Switch to list' : 'Switch to grid'}</Text>
      <Kbd {...theme} label="Change layout" keys={['Ctrl', 'Shift', 'G']} onPress={() => setGrid(v => !v)} />
    </View>
  )
}
